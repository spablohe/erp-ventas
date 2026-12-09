package es.meseta.ventas.pedidos;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.sql.PreparedStatement;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

@RestController
@RequestMapping("/api/pedidos")
@Tag(name = "Pedidos", description = "Pedidos de venta y su ciclo de vida")
public class PedidoController {

    public record PedidoDto(Long id, String numero, LocalDate fecha, String clienteRazonSocial,
                            String estado, BigDecimal total) { }

    public record LineaDto(
            @Schema(example = "Disco duro SSD 1 TB") @NotBlank @Size(max = 100) String descripcion,
            @Schema(example = "5", minimum = "1") @Positive int cantidad,
            @Schema(description = "Precio unitario sin IVA", example = "100.00") @NotNull @PositiveOrZero BigDecimal precioUnitario,
            @Schema(description = "Descuento en %", example = "10.00") @DecimalMin("0") @DecimalMax("100") BigDecimal descuento) { }

    public record NuevoPedidoDto(
            @Schema(example = "Talleres Duero") @NotBlank @Size(max = 100) String clienteRazonSocial,
            @Schema(example = "1") @NotNull Long comercialId,
            @NotEmpty List<@Valid LineaDto> lineas) { }

    private static final String SELECT =
            "SELECT id, numero, fecha, cliente_razon_social, estado, total FROM pedido";

    private final JdbcTemplate jdbc;

    public PedidoController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    private PedidoDto map(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new PedidoDto(rs.getLong(1), rs.getString(2), rs.getDate(3).toLocalDate(),
                rs.getString(4), rs.getString(5), rs.getBigDecimal(6));
    }

    @Operation(summary = "Listar pedidos", description = "Devuelve los pedidos, del más reciente al más antiguo, "
            + "opcionalmente filtrados por estado. Con «limite» devuelve solo los N más recientes; "
            + "la cabecera X-Total-Count indica cuántos hay en total.")
    @GetMapping
    public ResponseEntity<List<PedidoDto>> listar(@RequestParam(required = false) String estado,
                                                  @RequestParam(required = false) Integer limite) {
        if (limite != null && (limite < 1 || limite > 500)) {
            throw new ErrorApi(HttpStatus.BAD_REQUEST, "El límite debe estar entre 1 y 500");
        }
        String where = estado == null ? "" : " WHERE estado = ?";
        List<Object> args = new ArrayList<>();
        if (estado != null) args.add(estado);
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM pedido" + where, Long.class, args.toArray());

        String sql = SELECT + where + " ORDER BY id DESC";
        if (limite != null) { sql += " LIMIT ?"; args.add(limite); }
        List<PedidoDto> pedidos = jdbc.query(sql, (rs, i) -> map(rs), args.toArray());
        return ResponseEntity.ok().header("X-Total-Count", String.valueOf(total)).body(pedidos);
    }

    @Operation(summary = "Consultar un pedido")
    @ApiResponse(responseCode = "404", description = "No existe un pedido con ese id")
    @GetMapping("/{id}")
    public PedidoDto obtener(@PathVariable Long id) {
        return jdbc.query(SELECT + " WHERE id = ?", (rs, i) -> map(rs), id).stream().findFirst()
                .orElseThrow(() -> new ErrorApi(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }

    /** Total con IVA (21 %): suma de cantidad × precio × (1 − descuento/100), redondeado a 2 decimales. */
    static BigDecimal total(List<LineaDto> lineas) {
        BigDecimal base = BigDecimal.ZERO;
        for (LineaDto l : lineas) {
            BigDecimal dto = l.descuento() == null ? BigDecimal.ZERO : l.descuento();
            base = base.add(l.precioUnitario().multiply(BigDecimal.valueOf(l.cantidad()))
                    .multiply(BigDecimal.ONE.subtract(dto.movePointLeft(2))));
        }
        return base.multiply(new BigDecimal("1.21")).setScale(2, RoundingMode.HALF_UP);
    }

    @Operation(summary = "Crear un pedido", description = "Crea un pedido en estado BORRADOR y calcula su total con IVA (21 %).")
    @ApiResponse(responseCode = "201", description = "Pedido creado")
    @ApiResponse(responseCode = "400", description = "Datos no válidos")
    @PostMapping
    @Transactional
    public ResponseEntity<PedidoDto> crear(@Valid @RequestBody NuevoPedidoDto nuevo) {
        // El número se obtiene del id que genera la base de datos, que es único aunque
        // lleguen varias peticiones a la vez. Antes se calculaba con SELECT MAX(numero) + 1
        // y dos peticiones simultáneas podían obtener el mismo número (error 500).
        KeyHolder clave = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO pedido (numero, fecha, cliente_razon_social, comercial_id, total) VALUES (?,?,?,?,?)",
                    new String[] { "id" });
            ps.setString(1, "TMP-" + UUID.randomUUID().toString().substring(0, 16));   // cabe en VARCHAR(20)
            ps.setObject(2, LocalDate.now());
            ps.setString(3, nuevo.clienteRazonSocial());
            ps.setObject(4, nuevo.comercialId());
            ps.setBigDecimal(5, total(nuevo.lineas()));
            return ps;
        }, clave);
        Long id = clave.getKey().longValue();
        jdbc.update("UPDATE pedido SET numero = ? WHERE id = ?",
                String.format("P-%d-%04d", LocalDate.now().getYear(), id), id);
        for (LineaDto l : nuevo.lineas()) {
            jdbc.update("INSERT INTO linea_pedido (pedido_id, descripcion, cantidad, precio_unitario, descuento) VALUES (?,?,?,?,?)",
                    id, l.descripcion(), l.cantidad(), l.precioUnitario(), l.descuento() == null ? BigDecimal.ZERO : l.descuento());
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(obtener(id));
    }

    @Operation(summary = "Confirmar un pedido", description = "Pasa un pedido de BORRADOR a CONFIRMADO.")
    @ApiResponse(responseCode = "409", description = "El pedido no está en BORRADOR")
    @PostMapping("/{id}/confirmar")
    public PedidoDto confirmar(@PathVariable Long id) {
        return cambiarEstado(id, "BORRADOR", "CONFIRMADO");
    }

    @Operation(summary = "Servir un pedido", description = "Pasa un pedido de CONFIRMADO a SERVIDO.")
    @ApiResponse(responseCode = "409", description = "El pedido no está CONFIRMADO")
    @PostMapping("/{id}/servir")
    public PedidoDto servir(@PathVariable Long id) {
        return cambiarEstado(id, "CONFIRMADO", "SERVIDO");
    }

    private PedidoDto cambiarEstado(Long id, String desde, String hasta) {
        PedidoDto p = obtener(id);
        if (!desde.equals(p.estado()))
            throw new ErrorApi(HttpStatus.CONFLICT, "El pedido está " + p.estado() + " y debe estar " + desde);
        jdbc.update("UPDATE pedido SET estado = ? WHERE id = ?", hasta, id);
        return obtener(id);
    }

    public static class ErrorApi extends RuntimeException {
        final HttpStatus status;
        public ErrorApi(HttpStatus status, String msg) { super(msg); this.status = status; }
    }

    @ExceptionHandler(ErrorApi.class)
    ResponseEntity<Map<String, Object>> error(ErrorApi e) {
        return ResponseEntity.status(e.status).body(Map.of("status", e.status.value(), "message", e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> invalido(MethodArgumentNotValidException e) {
        var campos = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage()).toList();
        return ResponseEntity.badRequest().body(Map.of("status", 400, "message", "Datos no válidos", "errores", campos));
    }
}

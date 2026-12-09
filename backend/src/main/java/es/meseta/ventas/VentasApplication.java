package es.meseta.ventas;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

@SpringBootApplication
public class VentasApplication {

    public static void main(String[] args) {
        SpringApplication.run(VentasApplication.class, args);
    }

    @Bean
    OpenAPI api() {
        return new OpenAPI().info(new Info().title("API de Ventas · ERP Meseta").version("1.0")
                .description("Pedidos de venta y su ciclo de vida."));
    }
}

class Pedido {
  final int id;
  final String numero;
  final DateTime fecha;
  final String cliente;
  final String estado;
  final double total;

  const Pedido({required this.id, required this.numero, required this.fecha,
      required this.cliente, required this.estado, required this.total});

  factory Pedido.fromJson(Map<String, dynamic> j) => Pedido(
        id: j['id'] as int,
        numero: j['numero'] as String,
        fecha: DateTime.parse(j['fecha'] as String),
        cliente: j['clienteRazonSocial'] as String,
        estado: j['estado'] as String,
        total: (j['total'] as num).toDouble(),
      );
}

class LineaPedido {
  final String descripcion;
  final int cantidad;
  final double precioUnitario;
  final double descuento;

  const LineaPedido({required this.descripcion, required this.cantidad,
      required this.precioUnitario, this.descuento = 0});

  Map<String, dynamic> toJson() => {
        'descripcion': descripcion,
        'cantidad': cantidad,
        'precioUnitario': precioUnitario,
        'descuento': descuento,
      };
}

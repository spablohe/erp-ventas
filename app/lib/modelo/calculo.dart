import 'pedido.dart';

/// Total del pedido con IVA (21 %), redondeado a céntimos.
/// Debe coincidir con el que calcula la API al guardar el pedido.
double totalConIva(List<LineaPedido> lineas) {
  var base = 0.0;
  for (final l in lineas) {
    final importe = l.cantidad * l.precioUnitario * (1 - l.descuento / 100);
    base += (importe * 100).round() / 100; // importe de la línea en céntimos
  }
  return (base * 1.21 * 100).round() / 100;
}

/// Devuelve el mensaje de error del descuento o null si es válido.
String? validarDescuento(String? texto) {
  final valor = double.tryParse((texto ?? '').replaceAll(',', '.'));
  if (valor == null) return 'Escribe un número';
  return null;
}

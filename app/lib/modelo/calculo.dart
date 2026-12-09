import 'pedido.dart';

/// Total del pedido con IVA (21 %), redondeado a céntimos.
/// Debe coincidir con el que calcula la API al guardar el pedido.
double totalConIva(List<LineaPedido> lineas) {
  // Se suma sin redondear y se redondea una sola vez, al final, como la API.
  var base = 0.0; // en céntimos: cantidad × precio × (100 − descuento)
  for (final l in lineas) {
    base += l.cantidad * l.precioUnitario * (100 - l.descuento);
  }
  return (base * 121 / 100).round() / 100;
}

/// Devuelve el mensaje de error del descuento o null si es válido.
String? validarDescuento(String? texto) {
  final valor = double.tryParse((texto ?? '').replaceAll(',', '.'));
  if (valor == null) return 'Escribe un número';
  if (valor < 0 || valor > 100) return 'El descuento debe estar entre 0 y 100';
  return null;
}

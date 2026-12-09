import 'package:flutter_test/flutter_test.dart';
import 'package:pedidos_app/modelo/calculo.dart';
import 'package:pedidos_app/modelo/pedido.dart';

LineaPedido linea(int cantidad, double precio, [double descuento = 0]) =>
    LineaPedido(descripcion: 'Producto', cantidad: cantidad, precioUnitario: precio, descuento: descuento);

void main() {
  group('totalConIva', () {
    test('aplica el 21 % de IVA a una línea sin descuento', () {
      expect(totalConIva([linea(5, 100)]), 605.00);
    });

    test('aplica el descuento antes del IVA', () {
      expect(totalConIva([linea(5, 100, 10)]), 544.50);
    });

    test('coincide con la API cuando el importe de la línea tiene más de dos decimales', () {
      // 3 × 19,99 × 0,85 = 50,9745 → × 1,21 = 61,679… → 61,68 (lo que guarda la API)
      expect(totalConIva([linea(3, 19.99, 15)]), 61.68);
    });

    test('un pedido sin líneas vale 0', () {
      expect(totalConIva([]), 0);
    });
  });

  group('validarDescuento', () {
    test('acepta los límites 0 y 100', () {
      expect(validarDescuento('0'), isNull);
      expect(validarDescuento('100'), isNull);
    });

    test('acepta la coma decimal', () {
      expect(validarDescuento('12,5'), isNull);
    });

    test('rechaza valores fuera de 0-100', () {
      expect(validarDescuento('150'), isNotNull);
      expect(validarDescuento('-1'), isNotNull);
    });

    test('rechaza un texto que no es un número', () {
      expect(validarDescuento('diez'), 'Escribe un número');
    });
  });
}

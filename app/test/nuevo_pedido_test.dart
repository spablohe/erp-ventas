import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:pedidos_app/api/pedidos_api.dart';
import 'package:pedidos_app/pantallas/nuevo_pedido.dart';

void main() {
  late int peticiones;
  late PedidosApi api;

  setUp(() {
    peticiones = 0;
    api = PedidosApi(MockClient((req) async {
      peticiones++;
      return http.Response(
          jsonEncode({'id': 1, 'numero': 'P-2026-0001', 'fecha': '2026-12-09',
              'clienteRazonSocial': 'Talleres Duero', 'estado': 'BORRADOR', 'total': 605.0}),
          201, headers: {'content-type': 'application/json'});
    }));
  });

  Future<void> abrir(WidgetTester tester) =>
      tester.pumpWidget(MaterialApp(home: NuevoPedidoPage(api: api)));

  testWidgets('muestra el total con IVA de la línea', (tester) async {
    await abrir(tester);
    expect(find.textContaining('605,00'), findsOneWidget);
  });

  testWidgets('no envía el pedido si el descuento es mayor que 100', (tester) async {
    await abrir(tester);
    await tester.enterText(find.byKey(const Key('cliente')), 'Talleres Duero');
    await tester.enterText(find.byKey(const Key('descuento')), '150');
    await tester.tap(find.text('Guardar pedido'));
    await tester.pump();
    expect(find.text('El descuento debe estar entre 0 y 100'), findsOneWidget);
    expect(peticiones, 0);
  });

  testWidgets('exige el cliente', (tester) async {
    await abrir(tester);
    await tester.tap(find.text('Guardar pedido'));
    await tester.pump();
    expect(find.text('El cliente es obligatorio'), findsOneWidget);
    expect(peticiones, 0);
  });

  testWidgets('envía el pedido y muestra su número', (tester) async {
    await tester.pumpWidget(MaterialApp(
      home: Builder(builder: (context) => Scaffold(body: Center(child: ElevatedButton(
        onPressed: () => Navigator.push(context,
            MaterialPageRoute(builder: (_) => NuevoPedidoPage(api: api))),
        child: const Text('abrir'))))),
    ));
    await tester.tap(find.text('abrir'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('cliente')), 'Talleres Duero');
    await tester.tap(find.text('Guardar pedido'));
    await tester.pumpAndSettle();
    expect(peticiones, 1);
    expect(find.text('Pedido P-2026-0001 creado'), findsOneWidget);
  });
}

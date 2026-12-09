import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:pedidos_app/api/pedidos_api.dart';
import 'package:pedidos_app/pantallas/lista_pedidos.dart';

Map<String, dynamic> pedido(int id, String estado) => {
      'id': id, 'numero': 'P-2026-${id.toString().padLeft(4, '0')}', 'fecha': '2026-12-0$id',
      'clienteRazonSocial': 'Cliente $id', 'estado': estado, 'total': 100.0 * id,
    };

void main() {
  setUpAll(() => initializeDateFormatting('es'));

  testWidgets('muestra los pedidos que devuelve la API', (tester) async {
    final api = PedidosApi(MockClient((_) async => http.Response(
        jsonEncode([pedido(1, 'SERVIDO'), pedido(2, 'BORRADOR')]), 200)));
    await tester.pumpWidget(MaterialApp(home: ListaPedidosPage(api: api)));
    await tester.pumpAndSettle();
    expect(find.text('P-2026-0002 · Cliente 2'), findsOneWidget);
    expect(find.textContaining('200,00'), findsOneWidget);
  });

  testWidgets('avisa si la API no responde bien', (tester) async {
    final api = PedidosApi(MockClient((_) async => http.Response('error', 503)));
    await tester.pumpWidget(MaterialApp(home: ListaPedidosPage(api: api)));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('error')), findsOneWidget);
  });
}

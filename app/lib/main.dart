import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/date_symbol_data_local.dart';

import 'api/pedidos_api.dart';
import 'pantallas/lista_pedidos.dart';

Future<void> main() async {
  await initializeDateFormatting('es');
  runApp(PedidosApp(api: PedidosApi(http.Client())));
}

class PedidosApp extends StatelessWidget {
  final PedidosApi api;
  const PedidosApp({super.key, required this.api});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Pedidos · ERP Meseta',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: const Color(0xFF00769A)),
      home: ListaPedidosPage(api: api),
    );
  }
}

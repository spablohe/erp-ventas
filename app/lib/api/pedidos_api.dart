import 'dart:convert';

import 'package:http/http.dart' as http;

import '../modelo/pedido.dart';

class ErrorApi implements Exception {
  final int status;
  final String mensaje;
  ErrorApi(this.status, this.mensaje);
  @override
  String toString() => mensaje;
}

/// Acceso a la API de pedidos. El cliente HTTP se recibe desde fuera para
/// poder sustituirlo por un MockClient en las pruebas.
class PedidosApi {
  final http.Client cliente;
  final String baseUrl;

  PedidosApi(this.cliente, {this.baseUrl = 'http://localhost:8081'});

  Future<List<Pedido>> listar({String? estado}) async {
    final uri = Uri.parse(
      '$baseUrl/api/pedidos${estado == null ? '' : '?estado=$estado'}',
    );
    final resp = await cliente.get(uri);
    if (resp.statusCode != 200)
      throw ErrorApi(resp.statusCode, 'No se han podido cargar los pedidos');
    final datos = jsonDecode(utf8.decode(resp.bodyBytes)) as List;
    return datos
        .map((j) => Pedido.fromJson(j as Map<String, dynamic>))
        .toList();
  }

  Future<Pedido> crear(
    String cliente,
    int comercialId,
    List<LineaPedido> lineas,
  ) async {
    final resp = await this.cliente.post(
      Uri.parse('$baseUrl/api/pedidos'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'clienteRazonSocial': cliente,
        'comercialId': comercialId,
        'lineas': lineas.map((l) => l.toJson()).toList(),
      }),
    );
    final datos =
        jsonDecode(utf8.decode(resp.bodyBytes)) as Map<String, dynamic>;
    if (resp.statusCode != 201) {
      throw ErrorApi(
        resp.statusCode,
        (datos['errores'] as List?)?.join(' · ') ?? datos['message'] as String,
      );
    }
    return Pedido.fromJson(datos);
  }
}

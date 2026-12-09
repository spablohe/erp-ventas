import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../api/pedidos_api.dart';
import '../modelo/pedido.dart';
import 'nuevo_pedido.dart';

class ListaPedidosPage extends StatefulWidget {
  final PedidosApi api;
  const ListaPedidosPage({super.key, required this.api});

  @override
  State<ListaPedidosPage> createState() => _ListaPedidosPageState();
}

class _ListaPedidosPageState extends State<ListaPedidosPage> {
  late Future<List<Pedido>> _pedidos;
  // Los formateadores se crean una vez, no en cada fila.
  final _fecha = DateFormat('d MMM y', 'es');
  final _euros = NumberFormat.currency(locale: 'es_ES', symbol: '€');

  @override
  void initState() {
    super.initState();
    _pedidos = widget.api.listar();
  }

  void _recargar() => setState(() => _pedidos = widget.api.listar());

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pedidos')),
      floatingActionButton: FloatingActionButton.extended(
        icon: const Icon(Icons.add),
        label: const Text('Nuevo pedido'),
        onPressed: () async {
          await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => NuevoPedidoPage(api: widget.api)),
          );
          _recargar();
        },
      ),
      body: FutureBuilder<List<Pedido>>(
        future: _pedidos,
        builder: (context, snap) {
          if (snap.hasError) {
            return Center(
              child: Text('${snap.error}', key: const Key('error')),
            );
          }
          if (!snap.hasData)
            return const Center(child: CircularProgressIndicator());
          final pedidos = [...snap.data!]
            ..sort((a, b) => b.fecha.compareTo(a.fecha));
          // ListView.builder solo construye las filas visibles (antes se creaban las 2000).
          return ListView.builder(
            itemCount: pedidos.length,
            itemBuilder: (context, i) {
              final p = pedidos[i];
              return Card(
                child: ListTile(
                  title: Text('${p.numero} · ${p.cliente}'),
                  subtitle: Text(_fecha.format(p.fecha)),
                  trailing: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        _euros.format(p.total),
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                      Text(
                        p.estado,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

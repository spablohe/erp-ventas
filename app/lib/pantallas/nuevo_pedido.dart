import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../api/pedidos_api.dart';
import '../modelo/calculo.dart';
import '../modelo/pedido.dart';

class NuevoPedidoPage extends StatefulWidget {
  final PedidosApi api;
  const NuevoPedidoPage({super.key, required this.api});

  @override
  State<NuevoPedidoPage> createState() => _NuevoPedidoPageState();
}

class _NuevoPedidoPageState extends State<NuevoPedidoPage> {
  final _form = GlobalKey<FormState>();
  final _cliente = TextEditingController();
  final _descripcion = TextEditingController(text: 'Disco duro SSD 1 TB');
  final _cantidad = TextEditingController(text: '5');
  final _precio = TextEditingController(text: '100');
  final _descuento = TextEditingController(text: '0');
  final _euros = NumberFormat.currency(locale: 'es_ES', symbol: '€');
  bool _guardando = false;

  double _num(TextEditingController c) =>
      double.tryParse(c.text.replaceAll(',', '.')) ?? 0;

  LineaPedido get _linea => LineaPedido(
    descripcion: _descripcion.text.trim(),
    cantidad: _num(_cantidad).toInt(),
    precioUnitario: _num(_precio),
    descuento: _num(_descuento),
  );

  Future<void> _guardar() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _guardando = true);
    final mensajero = ScaffoldMessenger.of(context);
    try {
      final p = await widget.api.crear(_cliente.text.trim(), 1, [_linea]);
      mensajero.showSnackBar(
        SnackBar(content: Text('Pedido ${p.numero} creado')),
      );
      if (mounted) Navigator.pop(context);
    } on ErrorApi catch (e) {
      mensajero.showSnackBar(SnackBar(content: Text(e.mensaje)));
    } finally {
      if (mounted) setState(() => _guardando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Nuevo pedido')),
      body: Form(
        key: _form,
        onChanged: () => setState(() {}),
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              key: const Key('cliente'),
              controller: _cliente,
              decoration: const InputDecoration(labelText: 'Cliente'),
              validator: (v) => (v == null || v.trim().isEmpty)
                  ? 'El cliente es obligatorio'
                  : null,
            ),
            TextFormField(
              controller: _descripcion,
              decoration: const InputDecoration(labelText: 'Producto'),
            ),
            TextFormField(
              key: const Key('cantidad'),
              controller: _cantidad,
              decoration: const InputDecoration(labelText: 'Cantidad'),
              keyboardType: TextInputType.number,
            ),
            TextFormField(
              key: const Key('precio'),
              controller: _precio,
              decoration: const InputDecoration(labelText: 'Precio (€)'),
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
            ),
            TextFormField(
              key: const Key('descuento'),
              controller: _descuento,
              decoration: const InputDecoration(labelText: 'Descuento (%)'),
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              validator: validarDescuento,
            ),
            const SizedBox(height: 24),
            Text(
              'Total con IVA: ${_euros.format(totalConIva([_linea]))}',
              key: const Key('total'),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: _guardando ? null : _guardar,
              child: const Text('Guardar pedido'),
            ),
          ],
        ),
      ),
    );
  }
}

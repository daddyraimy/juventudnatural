document.addEventListener('DOMContentLoaded', () => {
    // PROTECCIÓN DE ACCESO
    const currentUser = JSON.parse(localStorage.getItem('juventud-user'));
    if (!currentUser || currentUser.rol !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    // Navegación
    const navLinks = document.querySelectorAll('.sidebar nav a[data-section]');
    const sections = document.querySelectorAll('.admin-section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.dataset.section;

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(`section-${target}`).classList.add('active');

            if (target === 'dashboard') loadStats();
            if (target === 'orders') loadOrders();
            if (target === 'products') loadAdminProducts();
            if (target === 'coupons') loadCoupons();
        });
    });

    // Cargar Estadísticas
    const loadStats = async () => {
        try {
            const res = await fetch('api_admin.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get_stats', usuario_id: currentUser.id })
            });
            const data = await res.json();
            if (data.success) {
                document.getElementById('stat-ventas').textContent = `RD$${parseFloat(data.stats.ventas).toFixed(2)}`;
                document.getElementById('stat-pedidos').textContent = data.stats.pedidos;
                document.getElementById('stat-usuarios').textContent = data.stats.usuarios;
            }
        } catch (e) { console.error(e); }
    };

    // Cargar Pedidos
    const loadOrders = async () => {
        const table = document.getElementById('table-orders');
        table.innerHTML = '<tr><td colspan="6">Cargando...</td></tr>';
        try {
            const res = await fetch('api_admin.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get_orders', usuario_id: currentUser.id })
            });
            const data = await res.json();
            if (data.success) {
                table.innerHTML = data.orders.map(o => `
                    <tr>
                        <td>#${o.id}</td>
                        <td>${o.usuario_nombre}</td>
                        <td>${o.direccion}</td>
                        <td>RD$${o.total}</td>
                        <td><span style="background:#E3F2FD; color:#1565C0; padding:0.2rem 0.5rem; border-radius:4px; font-size:0.8rem;">${o.estado}</span></td>
                        <td>${o.fecha_pedido}</td>
                    </tr>
                `).join('');
            }
        } catch (e) { console.error(e); }
    };

    // Cargar Cupones
    const loadCoupons = async () => {
        const table = document.getElementById('table-coupons');
        table.innerHTML = '<tr><td colspan="5">Cargando...</td></tr>';
        try {
            const res = await fetch('api_admin.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get_coupons', usuario_id: currentUser.id })
            });
            const data = await res.json();
            if (data.success) {
                table.innerHTML = data.coupons.map(c => `
                    <tr>
                        <td>${c.id}</td>
                        <td><strong>${c.codigo}</strong></td>
                        <td>${c.descuento}%</td>
                        <td>${c.usos} / ${c.limite}</td>
                        <td>${c.activo ? '✅ Activo' : '❌ Inactivo'}</td>
                        <td><button class="btn-delete" onclick="deleteCoupon(${c.id})">Borrar</button></td>
                    </tr>
                `).join('');
            }
        } catch (e) { console.error(e); }
    };

    // Agregar Cupón
    const formAddCoupon = document.getElementById('form-add-coupon');
    if (formAddCoupon) {
        formAddCoupon.addEventListener('submit', async (e) => {
            e.preventDefault();
            const codigo = document.getElementById('coupon-code').value.toUpperCase();
            const descuento = document.getElementById('coupon-discount').value;
            const limite = document.getElementById('coupon-limit').value;

            try {
                const res = await fetch('api_admin.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'add_coupon', codigo, descuento, limite, usuario_id: currentUser.id })
                });
                const data = await res.json();
                if (data.success) {
                    alert(data.message);
                    formAddCoupon.reset();
                    loadCoupons();
                }
            } catch (e) { console.error(e); }
        });
    }

    // Cargar Productos Admin
    const loadAdminProducts = async () => {
        const table = document.getElementById('table-products');
        table.innerHTML = '<tr><td colspan="5">Cargando...</td></tr>';
        try {
            const res = await fetch('api_productos.php?action=list');
            const data = await res.json();
            if (data.success) {
                table.innerHTML = data.data.map(p => `
                    <tr>
                        <td>#${p.id}</td>
                        <td><img src="${p.imagen}" width="40" style="border-radius:5px;"></td>
                        <td><strong>${p.nombre}</strong></td>
                        <td>RD$${p.precio}</td>
                        <td><button class="btn-delete" onclick="deleteProduct(${p.id})">Borrar</button></td>
                    </tr>
                `).join('');
            }
        } catch (e) { console.error(e); }
    };

    // Agregar Producto
    const formAddProduct = document.getElementById('form-add-product');
    if (formAddProduct) {
        formAddProduct.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nombre = document.getElementById('prod-name').value;
            const precio = document.getElementById('prod-price').value;
            const imagen = document.getElementById('prod-img').value;

            try {
                const res = await fetch('api_productos.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'add', nombre, precio, imagen, usuario_id: currentUser.id })
                });
                const data = await res.json();
                if (data.success) {
                    alert(data.message);
                    formAddProduct.reset();
                    loadAdminProducts();
                }
            } catch (e) { console.error(e); }
        });
    }

    // Borrar Producto
    window.deleteProduct = async (id) => {
        if (!confirm('¿Seguro que quieres eliminar este producto?')) return;
        try {
            const res = await fetch('api_productos.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete', id, usuario_id: currentUser.id })
            });
            const data = await res.json();
            if (data.success) {
                loadAdminProducts();
            }
        } catch (e) { console.error(e); }
    };

    // Borrar Cupón (Global para el onclick)
    window.deleteCoupon = async (id) => {
        if (!confirm('¿Seguro que quieres borrar este cupón?')) return;
        try {
            const res = await fetch('api_admin.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete_coupon', id, usuario_id: currentUser.id })
            });
            const data = await res.json();
            if (data.success) {
                loadCoupons();
            }
        } catch (e) { console.error(e); }
    };

    // Inicio
    loadStats();
});

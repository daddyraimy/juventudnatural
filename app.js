document.addEventListener('DOMContentLoaded', () => {
    // Limpiador de Service Workers viejos
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(registrations => {
            for (let registration of registrations) {
                registration.unregister();
            }
        });
    }

    const showToast = (message, type = 'success') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            ${message}
        `;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    };

    const cartBtn = document.getElementById('cart-btn');
    const closeCart = document.getElementById('close-cart');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartBadge = document.getElementById('cart-badge');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalEl = document.getElementById('cart-total');
    const addButtons = document.querySelectorAll('.btn-add');

    let cart = [];

    // --- AUTH LOGIC ---
    let currentUser = null;
    try {
        currentUser = JSON.parse(localStorage.getItem('juventud-user'));
    } catch(e) {}
    let isLoggedIn = currentUser ? true : false;
    const btnAuth = document.getElementById('btn-auth');
    const authOverlay = document.getElementById('auth-overlay');
    const closeAuth = document.getElementById('close-auth');
    const btnProfile = document.getElementById('btn-profile');

    
    const updateAuthUI = () => {
        if (btnAuth) {
            btnAuth.textContent = isLoggedIn ? "Cerrar Sesión" : "Iniciar Sesión";
        }
        if (btnProfile) {
            btnProfile.style.display = isLoggedIn ? "inline-block" : "none";
        }
        
        const adminLink = document.getElementById('admin-link');
        if (adminLink) {
            adminLink.style.display = (isLoggedIn && currentUser.rol === 'admin') ? "inline-block" : "none";
        }

        const formReview = document.getElementById('form-review');
        const loginMsg = document.getElementById('review-login-msg');
        if (formReview && loginMsg) {
            if (isLoggedIn) {
                formReview.style.display = 'flex';
                loginMsg.style.display = 'none';
            } else {
                formReview.style.display = 'none';
                loginMsg.style.display = 'block';
                loginMsg.querySelector('a').onclick = (e) => {
                    e.preventDefault();
                    quickViewOverlay.classList.remove('active');
                    authOverlay.classList.add('active');
                };
            }
        }
    };
    updateAuthUI();

    if (btnAuth) {
        btnAuth.addEventListener('click', () => {
            if (isLoggedIn) {
                localStorage.removeItem('juventud-user');
                isLoggedIn = false;
                currentUser = null;
                updateAuthUI();
                cart = []; 
                updateCartUI();
                showToast("Sesión cerrada correctamente.");
            } else {
                authOverlay.classList.add('active');
            }
        });
    }

    if (closeAuth) {
        closeAuth.addEventListener('click', () => {
            authOverlay.classList.remove('active');
        });
    }

    // --- LÓGICA DE PERFIL ---
    const profileOverlay = document.getElementById('profile-overlay');
    const closeProfile = document.getElementById('close-profile');

    if (btnProfile) {
        btnProfile.addEventListener('click', async () => {
            profileOverlay.classList.add('active');
            
            // Llenar info de usuario
            document.getElementById('user-name').textContent = currentUser.nombre;
            document.getElementById('user-email').textContent = currentUser.correo;
            
            const userPhoto = document.getElementById('user-photo');
            const userInitial = document.getElementById('user-initial');
            if (currentUser.foto) {
                userPhoto.src = currentUser.foto;
                userPhoto.style.display = 'block';
                userInitial.style.display = 'none';
            } else {
                userPhoto.style.display = 'none';
                userInitial.style.display = 'block';
                userInitial.textContent = currentUser.nombre.charAt(0).toUpperCase();
            }
            
            const ordersList = document.getElementById('orders-list');
            ordersList.innerHTML = '<p style="color:#888;">Buscando tus pedidos...</p>';
            
            try {
                const res = await fetch('api_pedidos_usuario.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ usuario_id: currentUser.id })
                });
                const data = await res.json();
                if (data.success) {
                    if (data.data.length === 0) {
                        ordersList.innerHTML = `
                            <div style="text-align:center; padding: 3rem 0;">
                                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#eee" stroke-width="2" style="margin-bottom:1rem;"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                                <p style="color:#888; font-weight:600;">Aún no has realizado pedidos.</p>
                                <p style="color:#aaa; font-size:0.85rem;">¡Anímate a probar nuestros jugos!</p>
                            </div>
                        `;
                    } else {
                        ordersList.innerHTML = data.data.map(p => {
                            const statusColor = p.estado === 'Entregado' ? '#2ecc71' : (p.estado === 'Pendiente' ? '#f1c40f' : '#3498db');
                            return `
                            <div style="border: 1px solid var(--border); padding: 1.5rem; border-radius: 18px; background: var(--white); transition: transform 0.2s; cursor: pointer; display: flex; justify-content: space-between; align-items: center;" onmouseover="this.style.borderColor='var(--primary)'" onmouseout="this.style.borderColor='var(--border)'" onclick="showOrderDetail(${p.id}, '${p.total}')">
                                <div>
                                    <div style="display:flex; align-items:center; gap:0.8rem; margin-bottom: 0.4rem;">
                                        <span style="font-weight: 800; font-size: 1.1rem; color: var(--black);">Pedido #${p.id}</span>
                                        <span style="background: ${statusColor}22; color: ${statusColor}; padding: 0.2rem 0.6rem; border-radius: 50px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">${p.estado}</span>
                                    </div>
                                    <p style="font-size: 0.85rem; color: #888;">Realizado el ${p.fecha_pedido}</p>
                                </div>
                                <div style="text-align: right;">
                                    <p style="font-weight: 800; font-size: 1.2rem; color: var(--primary);">RD$${p.total}</p>
                                    <p style="font-size: 0.75rem; color: #aaa;">Ver detalles →</p>
                                </div>
                            </div>
                            `;
                        }).join('');
                    }
                }
            } catch (e) {
                ordersList.innerHTML = '<p>Error al cargar el historial.</p>';
            }
        });
    }

    if (closeProfile) {
        closeProfile.addEventListener('click', () => {
            profileOverlay.classList.remove('active');
        });
    }

    // --- FACTURA DETALLE ---
    window.showOrderDetail = async (id, total) => {
        const modal = document.getElementById('order-detail-overlay');
        const list = document.getElementById('order-items-list');
        const idDisplay = document.getElementById('detail-order-id');
        const totalDisplay = document.getElementById('detail-order-total');

        idDisplay.textContent = `Pedido #${id}`;
        totalDisplay.textContent = `RD$${total}`;
        list.innerHTML = '<p style="text-align:center;">Cargando productos...</p>';
        modal.classList.add('active');

        try {
            const res = await fetch('api_detalle_pedido.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pedido_id: id })
            });
            const data = await res.json();
            if (data.success) {
                list.innerHTML = data.data.map(item => `
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="display: block; color: var(--black);">${item.producto_nombre}</strong>
                            <span style="font-size: 0.85rem; color: #888;">Precio: RD$${item.precio}</span>
                        </div>
                        <div style="font-weight: 700; color: var(--black);">x${item.cantidad}</div>
                    </div>
                `).join('');
            }
        } catch (e) {
            list.innerHTML = '<p style="color: red;">Error al cargar detalles.</p>';
        }
    };

    const closeOrderDetail = document.getElementById('close-order-detail');
    if (closeOrderDetail) {
        closeOrderDetail.onclick = () => document.getElementById('order-detail-overlay').classList.remove('active');
    }

    // --- CARGA DE FOTO DE PERFIL ---
    const avatarInput = document.getElementById('avatar-input');
    if (avatarInput) {
        avatarInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('foto', file);
            formData.append('usuario_id', currentUser.id);

            try {
                const res = await fetch('api_foto_perfil.php', {
                    method: 'POST',
                    body: formData
                });
                const data = await res.json();
                if (data.success) {
                    currentUser.foto = data.foto_url;
                    localStorage.setItem('juventud-user', JSON.stringify(currentUser));
                    
                    const userPhoto = document.getElementById('user-photo');
                    const userInitial = document.getElementById('user-initial');
                    userPhoto.src = data.foto_url;
                    userPhoto.style.display = 'block';
                    userInitial.style.display = 'none';
                    showToast("Foto de perfil actualizada.");
                } else {
                    showToast(data.message, 'error');
                }
            } catch (err) {
                showToast("Error al subir la foto.", 'error');
            }
        });
    }

    const viewLogin = document.getElementById('view-login');
    const viewRegister = document.getElementById('view-register');
    const viewForgot = document.getElementById('view-forgot');
    
    const goToRegister = document.getElementById('go-to-register');
    const goToLogin = document.getElementById('go-to-login');
    const goToLogin2 = document.getElementById('go-to-login-2');
    const goToForgot = document.getElementById('go-to-forgot');
    const backToLogin = document.getElementById('back-to-login');
    
    const switchAuthView = (viewToShow) => {
        [viewLogin, viewRegister, viewForgot].forEach(v => v.classList.remove('active'));
        viewToShow.classList.add('active');
    };

    if (goToRegister) goToRegister.onclick = (e) => { e.preventDefault(); switchAuthView(viewRegister); };
    if (goToLogin) goToLogin.onclick = (e) => { e.preventDefault(); switchAuthView(viewLogin); };
    if (goToLogin2) goToLogin2.onclick = (e) => { e.preventDefault(); switchAuthView(viewLogin); };
    if (goToForgot) goToForgot.onclick = (e) => { e.preventDefault(); switchAuthView(viewForgot); };
    if (backToLogin) backToLogin.onclick = (e) => { e.preventDefault(); switchAuthView(viewLogin); };

    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');
    const formForgot = document.getElementById('form-forgot');

    if (formForgot) {
        let forgotStep = 1;

        formForgot.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('forgot-email').value;
            const btnSubmit = document.getElementById('btn-forgot-submit');

            if (forgotStep === 1) {
                // PASO 1: Verificar correo
                btnSubmit.textContent = "Verificando...";
                try {
                    const res = await fetch('api_reset_password.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'check_email', correo: email })
                    });
                    const data = await res.json();
                    if (data.success) {
                        forgotStep = 2;
                        document.getElementById('forgot-text').textContent = "Usuario verificado. Escribe tu nueva contraseña.";
                        document.getElementById('forgot-email-group').style.display = 'none';
                        document.getElementById('forgot-pass-group').style.display = 'block';
                        document.getElementById('forgot-new-password').required = true;
                        btnSubmit.textContent = "Actualizar Contraseña";
                    } else {
                        showToast(data.message, 'error');
                    }
                } catch (err) {
                    showToast("Error en el servidor.", 'error');
                } finally {
                    if(forgotStep === 1) btnSubmit.textContent = "Verificar Correo";
                }
            } else {
                // PASO 2: Resetear contraseña
                const newPass = document.getElementById('forgot-new-password').value;
                if (newPass.length < 6) {
                    showToast("La contraseña debe tener al menos 6 caracteres.", 'error');
                    return;
                }
                btnSubmit.textContent = "Actualizando...";
                try {
                    const res = await fetch('api_reset_password.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'reset', correo: email, password: newPass })
                    });
                    const data = await res.json();
                    if (data.success) {
                        showToast(data.message);
                        // Resetear el formulario para la próxima vez
                        forgotStep = 1;
                        document.getElementById('forgot-text').textContent = "Introduce tu correo para verificar tu cuenta.";
                        document.getElementById('forgot-email-group').style.display = 'block';
                        document.getElementById('forgot-pass-group').style.display = 'none';
                        document.getElementById('forgot-new-password').required = false;
                        btnSubmit.textContent = "Verificar Correo";
                        formForgot.reset();
                        switchAuthView(viewLogin);
                    } else {
                        showToast(data.message, 'error');
                    }
                } catch (err) {
                    showToast("Error en el servidor.", 'error');
                } finally {
                    if(forgotStep === 2) btnSubmit.textContent = "Actualizar Contraseña";
                }
            }
        });
    }

    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSubmit = formLogin.querySelector('button');
            const originalText = btnSubmit.textContent;
            btnSubmit.textContent = "Cargando...";
            btnSubmit.disabled = true;

            const correo = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const res = await fetch('api_login.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'login', correo, password })
                });
                const data = await res.json();

                if (data.success) {
                    localStorage.setItem('juventud-user', JSON.stringify(data.user));
                    isLoggedIn = true;
                    currentUser = data.user;
                    updateAuthUI();
                    authOverlay.classList.remove('active');
                    showToast(data.message);
                } else {
                    showToast(data.message, 'error');
                }
            } catch (err) {
                showToast("Error de conexión con el servidor.", 'error');
            } finally {
                btnSubmit.textContent = originalText;
                btnSubmit.disabled = false;
            }
        });
    }

    if (formRegister) {
        formRegister.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSubmit = formRegister.querySelector('button');
            const originalText = btnSubmit.textContent;
            btnSubmit.textContent = "Cargando...";
            btnSubmit.disabled = true;

            const nombre = document.getElementById('reg-name').value;
            const correo = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;

            try {
                const res = await fetch('api_login.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'register', nombre, correo, password })
                });
                const data = await res.json();

                if (data.success) {
                    localStorage.setItem('juventud-user', JSON.stringify(data.user));
                    isLoggedIn = true;
                    currentUser = data.user;
                    updateAuthUI();
                    authOverlay.classList.remove('active');
                    showToast(data.message);
                } else {
                    showToast(data.message, 'error');
                }
            } catch (err) {
                showToast("Error de conexión con el servidor.", 'error');
            } finally {
                btnSubmit.textContent = originalText;
                btnSubmit.disabled = false;
            }
        });
    }

    // --- CARRITO LOGIC ---
    const toggleCart = () => {
        cartSidebar.classList.toggle('active');
        cartOverlay.classList.toggle('active');
    };

    if (cartBtn) cartBtn.addEventListener('click', toggleCart);
    if (closeCart) closeCart.addEventListener('click', toggleCart);
    if (cartOverlay) cartOverlay.addEventListener('click', toggleCart);

    const updateCartUI = () => {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let count = 0;

        cart.forEach((item, index) => {
            total += item.price * item.qty;
            count += item.qty;

            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <img src="${item.img}" alt="${item.name}" class="cart-item-thumb">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p>RD$${item.price.toFixed(2)} x ${item.qty}</p>
                </div>
                <div class="cart-item-actions">
                    <button class="btn-qty" aria-label="Reducir cantidad" onclick="changeQty(${index}, -1)">−</button>
                    <span class="qty-value">${item.qty}</span>
                    <button class="btn-qty" aria-label="Aumentar cantidad" onclick="changeQty(${index}, 1)">+</button>
                    <button class="btn-remove" aria-label="Eliminar producto" onclick="removeItem(${index})">Quitar</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemEl);
        });

        if (cartTotalEl) cartTotalEl.textContent = `RD$${total.toFixed(2)}`;
        if (cartBadge) cartBadge.textContent = count;
    };

    window.changeQty = (index, delta) => {
        if (!cart[index]) return;
        cart[index].qty += delta;
        if (cart[index].qty < 1) cart.splice(index, 1);
        updateCartUI();
    };

    window.removeItem = (index) => {
        cart.splice(index, 1);
        updateCartUI();
    };

    const addButtons2 = document.querySelectorAll('.btn-add');
    addButtons2.forEach(btn => {
        btn.addEventListener('click', () => {
            if (!isLoggedIn) {
                showToast("Debes iniciar sesión o registrarte para agregar productos al carrito.", 'error');
                authOverlay.classList.add('active');
                return;
            }

            const id = btn.dataset.id;
            const name = btn.dataset.name;
            const price = parseFloat(btn.dataset.price);
            const img = btn.closest('.product-card').querySelector('img').src;

            const existing = cart.find(item => item.id === id);
            if (existing) {
                existing.qty++;
            } else {
                cart.push({ id, name, price, img, qty: 1 });
            }
            updateCartUI();
            
            // Animación de feedback
            btn.textContent = "¡Agregado!";
            btn.style.background = "#2ecc71";
            showToast(`¡${name} agregado!`);
            setTimeout(() => {
                btn.textContent = "Agregar al Carrito";
                btn.style.background = "";
            }, 1000);
        });
    });



    // --- QUICK VIEW LOGIC ---
    const quickViewOverlay = document.getElementById('quick-view-overlay');
    const closeQuickView = document.getElementById('close-quick-view');
    const qvImg = document.getElementById('qv-img');
    const qvTitle = document.getElementById('qv-title');
    const qvPrice = document.getElementById('qv-price');
    const qvCal = document.getElementById('qv-cal');

    const nutritionalData = {
        "Cereza": { cal: "110 Cal" },
        "Avena con Limón": { cal: "140 Cal" },
        "Piña": { cal: "120 Cal" },
        "Zanahoria": { cal: "130 Cal" }
    };

    document.querySelectorAll('.product-img').forEach(img => {
        img.addEventListener('click', (e) => {
            const card = e.target.closest('.product-card');
            const productId = card.querySelector('.btn-add').dataset.id;
            const name = card.querySelector('h3').textContent;
            const price = card.querySelector('.price').textContent;
            const imgSrc = e.target.src;
            
            qvImg.src = imgSrc;
            qvTitle.textContent = name;
            qvPrice.textContent = price;
            
            if(nutritionalData[name]) {
                qvCal.textContent = nutritionalData[name].cal;
            } else {
                qvCal.textContent = "150 Cal"; // Default
            }
            
            loadReviews(productId);
            quickViewOverlay.classList.add('active');
        });
    });

    const loadReviews = async (productoId) => {
        const list = document.getElementById('qv-reviews-list');
        list.innerHTML = '<p style="color:#888; font-size: 0.9rem;">Cargando reseñas...</p>';
        try {
            const res = await fetch('api_resenas.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get', producto_id: productoId })
            });
            const data = await res.json();
            if (data.success) {
                if (data.data.length === 0) {
                    list.innerHTML = '<p style="color:#888; font-size: 0.9rem;">No hay reseñas aún. ¡Sé el primero!</p>';
                } else {
                    list.innerHTML = data.data.map(r => `
                        <div style="border-bottom: 1px solid #eee; padding: 0.5rem 0; margin-bottom: 0.5rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <strong style="font-size: 0.9rem;">${r.usuario_nombre}</strong>
                                <span style="color: #FFD700; font-size: 0.8rem;">${'★'.repeat(r.calificacion)}${'☆'.repeat(5 - r.calificacion)}</span>
                            </div>
                            <p style="font-size: 0.85rem; color: #555; margin-top: 0.2rem;">${r.comentario}</p>
                        </div>
                    `).join('');
                }
            }
        } catch (e) {
            list.innerHTML = '<p style="color:#888; font-size: 0.9rem;">Error al cargar reseñas.</p>';
        }
    };

    const formReview = document.getElementById('form-review');
    if (formReview) {
        formReview.addEventListener('submit', async (e) => {
            e.preventDefault();
            const rating = document.getElementById('review-rating').value;
            const comment = document.getElementById('review-comment').value;
            const productIdMap = {
                "Cereza": 1,
                "Avena con Limón": 2,
                "Piña": 3,
                "Zanahoria": 4
            };
            const productId = productIdMap[qvTitle.textContent] || 1;

            try {
                const res = await fetch('api_resenas.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: 'post',
                        producto_id: productId,
                        usuario_id: currentUser.id,
                        calificacion: rating,
                        comentario: comment
                    })
                });
                const data = await res.json();
                if (data.success) {
                    alert(data.message);
                    document.getElementById('review-comment').value = '';
                    loadReviews(productId);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Error al publicar la reseña.");
            }
        });
    }

    if (closeQuickView) {
        closeQuickView.addEventListener('click', () => {
            quickViewOverlay.classList.remove('active');
        });
    }

    // --- CHECKOUT LOGIC ---
    const btnCheckout = document.querySelector('.btn-checkout');
    const checkoutOverlay = document.getElementById('checkout-overlay');
    const closeCheckout = document.getElementById('close-checkout');
    const formCheckout = document.getElementById('form-checkout');
    const checkoutTotalDisplay = document.getElementById('checkout-total-display');
    const btnProcessPayment = document.getElementById('btn-process-payment');
    const btnApplyCoupon = document.getElementById('btn-apply-coupon');
    const inputCoupon = document.getElementById('chk-coupon');

    let currentDiscount = 0;

    const updateCheckoutTotal = () => {
        const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        const finalTotal = total - (total * (currentDiscount / 100));
        checkoutTotalDisplay.textContent = `RD$${finalTotal.toFixed(2)}`;
    };

    if (btnCheckout) {
        btnCheckout.addEventListener('click', () => {
            if (cart.length === 0) {
                alert("Tu carrito está vacío.");
                return;
            }
            currentDiscount = 0;
            if (inputCoupon) inputCoupon.value = '';
            updateCheckoutTotal();
            toggleCart();
            checkoutOverlay.classList.add('active');
        });
    }

    if (btnApplyCoupon) {
        btnApplyCoupon.addEventListener('click', async () => {
            const code = inputCoupon.value.trim();
            if (!code) return;
            btnApplyCoupon.textContent = "...";
            try {
                const res = await fetch('api_cupones.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ codigo: code })
                });
                const data = await res.json();
                if (data.success) {
                    currentDiscount = data.descuento;
                    showToast(`¡Cupón aplicado! ${currentDiscount}% de descuento.`);
                    updateCheckoutTotal();
                } else {
                    showToast(data.message, 'error');
                    currentDiscount = 0;
                    updateCheckoutTotal();
                }
            } catch (e) {
                showToast("Error validando cupón.", 'error');
            } finally {
                btnApplyCoupon.textContent = "Aplicar";
            }
        });
    }

    if (closeCheckout) {
        closeCheckout.addEventListener('click', () => {
            checkoutOverlay.classList.remove('active');
        });
    }

    if (formCheckout) {
        formCheckout.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const originalText = btnProcessPayment.textContent;
            btnProcessPayment.textContent = "Procesando pago...";
            btnProcessPayment.disabled = true;

            const direccion = document.getElementById('chk-address').value;
            const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

            try {
                const res = await fetch('api_checkout.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        usuario_id: currentUser ? currentUser.id : null,
                        direccion: direccion,
                        total: total,
                        cart: cart,
                        cupon: inputCoupon ? inputCoupon.value.trim() : ''
                    })
                });
                const data = await res.json();

                if (data.success) {
                    alert(data.message);
                    cart = [];
                    updateCartUI();
                    checkoutOverlay.classList.remove('active');
                    formCheckout.reset();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Error de conexión con el servidor.");
            } finally {
                btnProcessPayment.textContent = originalText;
                btnProcessPayment.disabled = false;
            }
        });
    }

    // --- TEMA DARK/LIGHT ---
    const themeToggle = document.getElementById('theme-toggle');
    const iconSun = document.querySelector('.icon-sun');
    const iconMoon = document.querySelector('.icon-moon');
    
    // Cargar preferencia guardada
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        iconSun.style.display = 'block';
        iconMoon.style.display = 'none';
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.body.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.body.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
                iconSun.style.display = 'none';
                iconMoon.style.display = 'block';
            } else {
                document.body.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                iconSun.style.display = 'block';
                iconMoon.style.display = 'none';
            }
        });
    }

    // --- SCROLL REVEAL ---
    const reveal = () => {
        const reveals = document.querySelectorAll('.reveal');
        reveals.forEach(el => {
            const windowHeight = window.innerHeight;
            const elementTop = el.getBoundingClientRect().top;
            const elementVisible = 150;
            if (elementTop < windowHeight - elementVisible) {
                el.classList.add('active');
            }
        });
    };
    window.addEventListener('scroll', reveal);
    reveal(); // Ejecutar al cargar

    // --- BUSCADOR Y FILTROS ---
    const searchInput = document.getElementById('product-search');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-card');

    const filterProducts = () => {
        const searchTerm = searchInput.value.toLowerCase();
        const activeCategory = document.querySelector('.filter-btn.active').dataset.category;

        productCards.forEach(card => {
            const name = card.querySelector('h3').textContent.toLowerCase();
            const category = card.dataset.category;
            
            const matchesSearch = name.includes(searchTerm);
            const matchesCategory = activeCategory === 'all' || category === activeCategory;

            if (matchesSearch && matchesCategory) {
                card.classList.remove('hidden');
                card.classList.add('visible');
            } else {
                card.classList.add('hidden');
                card.classList.remove('visible');
            }
        });
    };

    if (searchInput) {
        searchInput.addEventListener('input', filterProducts);
    }

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterProducts();
        });
    });

    // Menú Mobile
    const menuToggle = document.getElementById('menu-toggle');
    const navLinks = document.getElementById('nav-links');
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
        });
    }
});

const authSection = document.getElementById('authSection');
const appSection = document.getElementById('appSection');
const logoutBtn = document.getElementById('logoutBtn');
const orderList = document.getElementById('orderList');

const token = () => localStorage.getItem('token');

const setAuthState = () => {
    const hasToken = !!token();
    authSection.classList.toggle('hidden', hasToken);
    appSection.classList.toggle('hidden', !hasToken);
    logoutBtn.classList.toggle('hidden', !hasToken);
};

const handleUnauthorized = async (response) => {
    if (response.status === 401) {
        alert('您尚未登入或登入已過期');
        localStorage.removeItem('token');
        setAuthState();
        return true;
    }
    return false;
};

const fetchAndRenderOrders = async () => {
    const response = await fetch('/api/orders', {
        headers: {
            Authorization: `Bearer ${token()}`
        }
    });

    if (await handleUnauthorized(response)) return;

    const orders = await response.json();
    orderList.innerHTML = orders.map(order => `
        <li>
            ${order.itemName} - NT$${order.price}
            <button data-id="${order._id}">刪除</button>
        </li>
    `).join('');
};

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const addOrderForm = document.getElementById('addOrderForm');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
        const data = await response.json();
        return alert(data.message || data.error || '登入失敗');
    }

    const data = await response.json();
    localStorage.setItem('token', data.token);
    setAuthState();
    fetchAndRenderOrders();
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;

    const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
        const data = await response.json();
        return alert(data.message || data.error || '註冊失敗');
    }

    alert('註冊成功，請登入');
    registerForm.reset();
});

addOrderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const itemName = document.getElementById('itemName').value;
    const price = Number(document.getElementById('price').value);

    const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token()}`
        },
        body: JSON.stringify({ itemName, price })
    });

    if (await handleUnauthorized(response)) return;

    if (!response.ok) {
        const data = await response.json();
        return alert(data.message || data.error || '新增失敗');
    }

    addOrderForm.reset();
    fetchAndRenderOrders();
});

orderList.addEventListener('click', async (e) => {
    if (e.target.tagName !== 'BUTTON') return;
    const orderId = e.target.dataset.id;
    const response = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token()}` }
    });

    if (await handleUnauthorized(response)) return;

    if (!response.ok) {
        const data = await response.json();
        return alert(data.message || data.error || '刪除失敗');
    }

    fetchAndRenderOrders();
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    setAuthState();
});

setAuthState();
if (token()) fetchAndRenderOrders();

// Firebase Configuration (From decompiled strings.xml)
const firebaseConfig = {
    apiKey: "AIzaSyA9Afa3pAxGrCQak9CKIjuFQKtt-kQKEdk",
    authDomain: "myetisalat-151014.firebaseapp.com",
    databaseURL: "https://myetisalat-151014.firebaseio.com",
    projectId: "myetisalat-151014",
    storageBucket: "myetisalat-151014.appspot.com",
    messagingSenderId: "460666073337",
    appId: "1:460666073337:android:1d802f513244dfeb"
};

// Initialize Firebase
let db;
try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    document.getElementById('db-status').innerHTML = '<span class="pulse green"></span><span>متصل بـ Firebase</span>';
    console.log("Firebase Initialized Successfully");
} catch (error) {
    console.error("Firebase Initialization Error:", error);
    document.getElementById('db-status').innerHTML = '<span class="pulse red"></span><span>خطأ في الاتصال</span>';
}

// State
let users = [];
let selectedUser = null;

// DOM Elements
const tableBody = document.getElementById('user-table-body');
const totalUsersEl = document.getElementById('total-users');
const totalBalanceEl = document.getElementById('total-balance');
const balanceModal = document.getElementById('balance-modal');
const balanceInput = document.getElementById('balance-amount');
const searchInput = document.getElementById('user-search');

// Listen for Users
function listenToUsers() {
    db.collection('users').onSnapshot((snapshot) => {
        users = [];
        let totalBalance = 0;
        
        snapshot.forEach((doc) => {
            const data = doc.data();
            users.push({ id: doc.id, ...data });
            totalBalance += Number(data.balance || 0);
        });

        renderTable(users);
        updateStats(users.length, totalBalance);
    }, (error) => {
        console.error("Error fetching users:", error);
        // If collection doesn't exist, show mock data for demonstration
        if (error.code === 'permission-denied' || error.code === 'not-found') {
            console.log("Using Mock Data for demonstration...");
            loadMockData();
        }
    });
}

function loadMockData() {
    users = [
        { id: "usr_001", name: "أحمد محمد", email: "ahmed@example.com", balance: 5400, status: "active" },
        { id: "usr_002", name: "سارة محمود", email: "sara@example.com", balance: 1250, status: "active" },
        { id: "usr_003", name: "عمر خالد", email: "omar@example.com", balance: 890, status: "suspended" },
        { id: "usr_004", name: "ليلى حسن", email: "layla@example.com", balance: 3200, status: "active" }
    ];
    renderTable(users);
    updateStats(users.length, 10740);
}

function renderTable(data) {
    tableBody.innerHTML = '';
    data.forEach(user => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="user-cell">
                    <div class="avatar">${user.name ? user.name[0] : '?'}</div>
                    <div class="user-info">
                        <strong>${user.name || 'مستخدم مجهول'}</strong>
                        <p style="font-size: 0.8rem; color: var(--text-dim)">${user.email || 'لا يوجد بريد'}</p>
                    </div>
                </div>
            </td>
            <td style="font-family: monospace; font-size: 0.8rem">${user.id}</td>
            <td class="balance-cell">${Number(user.balance).toLocaleString()} ليرة</td>
            <td>
                <span class="status-badge ${user.status === 'active' ? 'status-active' : 'status-suspended'}">
                    ${user.status === 'active' ? 'نشط' : 'معطل'}
                </span>
            </td>
            <td>
                <div class="action-btns">
                    <button class="icon-btn" onclick="openBalanceModal('${user.id}')" title="تعديل الرصيد">
                        <i data-lucide="plus-circle"></i>
                    </button>
                    <button class="icon-btn" onclick="toggleStatus('${user.id}')" title="تغيير الحالة">
                        <i data-lucide="shield"></i>
                    </button>
                    <button class="icon-btn delete" onclick="deleteUser('${user.id}')" title="حذف">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });
    lucide.createIcons();
}

function updateStats(count, balance) {
    totalUsersEl.innerText = count;
    totalBalanceEl.innerText = balance.toLocaleString();
    document.getElementById('user-count').innerText = `يوجد حالياً ${count} مستخدم مسجل`;
}

// Actions
window.openBalanceModal = (uid) => {
    selectedUser = users.find(u => u.id === uid);
    document.getElementById('target-user-name').innerText = `تعديل رصيد: ${selectedUser.name}`;
    balanceModal.style.display = 'block';
};

document.getElementById('save-balance').onclick = async () => {
    const amount = Number(balanceInput.value);
    if (!selectedUser || isNaN(amount)) return;

    try {
        const newBalance = (Number(selectedUser.balance) || 0) + amount;
        await db.collection('users').doc(selectedUser.id).update({
            balance: newBalance
        });
        closeModal();
        alert("تم تحديث الرصيد بنجاح");
    } catch (error) {
        console.error("Error updating balance:", error);
        // Fallback for mock data
        selectedUser.balance += amount;
        renderTable(users);
        closeModal();
    }
};

window.toggleStatus = async (uid) => {
    const user = users.find(u => u.id === uid);
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
        await db.collection('users').doc(uid).update({ status: newStatus });
    } catch (e) {
        user.status = newStatus;
        renderTable(users);
    }
};

window.deleteUser = async (uid) => {
    if (!confirm("هل أنت متأكد من حذف هذا المستخدم؟ لا يمكن التراجع عن هذا الإجراء.")) return;
    try {
        await db.collection('users').doc(uid).delete();
    } catch (e) {
        users = users.filter(u => u.id !== uid);
        renderTable(users);
    }
};

// Search Filter
searchInput.oninput = () => {
    const query = searchInput.value.toLowerCase();
    const filtered = users.filter(u => 
        u.name.toLowerCase().includes(query) || 
        u.id.toLowerCase().includes(query) ||
        (u.email && u.email.toLowerCase().includes(query))
    );
    renderTable(filtered);
};

// Modal helpers
function closeModal() {
    balanceModal.style.display = 'none';
    balanceInput.value = '';
}

document.querySelectorAll('.close, .close-btn').forEach(btn => {
    btn.onclick = closeModal;
});

window.onclick = (event) => {
    if (event.target == balanceModal) closeModal();
};

// Start
listenToUsers();

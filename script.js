
// ============================================
// GARISSA UNIVERSITY RECORD CENTRE MANAGEMENT
// APPLICATION JAVASCRIPT
// ============================================

const API = "http://127.0.0.1:3000";

let currentUser = null;
let allRecords = [];

// ============================================
// HELPER FUNCTIONS
// ============================================

const getElement = (id) => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

async function apiGet(endpoint) {
    const response = await fetch(`${API}/${endpoint}`);

    if (!response.ok) {
        throw new Error(`Could not load ${endpoint}`);
    }

    return response.json();
}

function showToast(message) {
    const toast = getElement("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function setDatabaseStatus(online) {
    const status = getElement("databaseStatus");

    if (!status) return;

    status.textContent = online
        ? "Connected successfully"
        : "Connection unavailable";

    status.style.color = online ? "#21834b" : "#dc5353";
}

// ============================================
// LOGIN SYSTEM - DEVELOPMENT DEMONSTRATION
// ============================================

async function loginUser(event) {
    event.preventDefault();

    const email = getElement("email").value.trim().toLowerCase();
    const password = getElement("password").value;
    const error = getElement("loginError");
    const button = getElement("loginButton");

    error.textContent = "";
    button.disabled = true;
    button.textContent = "Signing in...";

    try {
        const users = await apiGet("users");

        const user = users.find(account =>
            account.email.toLowerCase() === email &&
            account.password === password &&
            account.status === "Active"
        );

        if (!user) {
            error.textContent = "Invalid email or password, or inactive account.";
            return;
        }

        currentUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department
        };

        sessionStorage.setItem(
            "gurcmsUser",
            JSON.stringify(currentUser)
        );

        openApplication();

    } catch (err) {
        error.textContent =
            "Unable to connect to the database. Start JSON Server and try again.";

        console.error(err);

    } finally {
        button.disabled = false;
        button.innerHTML = 'Sign In <i class="fas fa-arrow-right"></i>';
    }
}

// ============================================
// OPEN APPLICATION
// ============================================

function openApplication() {
    getElement("loginPage").classList.add("hidden");
    getElement("app").classList.remove("hidden");

    getElement("userName").textContent = currentUser.name;
    getElement("userRole").textContent = currentUser.role;
    getElement("userAvatar").textContent =
        currentUser.name.charAt(0).toUpperCase();

    getElement("signedInUser").textContent = currentUser.name;

    updateDate();

    loadDashboard();
}

// ============================================
// RESTORE SESSION
// ============================================

function restoreSession() {
    const savedUser = sessionStorage.getItem("gurcmsUser");

    if (!savedUser) return;

    try {
        currentUser = JSON.parse(savedUser);

        openApplication();

    } catch (error) {
        sessionStorage.removeItem("gurcmsUser");
        console.error("Session restoration failed:", error);
    }
}

// ============================================
// LOGOUT
// ============================================

function logoutUser() {
    sessionStorage.removeItem("gurcmsUser");

    currentUser = null;

    getElement("app").classList.add("hidden");
    getElement("loginPage").classList.remove("hidden");

    getElement("loginForm").reset();
    getElement("loginError").textContent = "";

    showToast("You have signed out successfully.");
}

// ============================================
// DATE
// ============================================

function updateDate() {
    const today = new Date();

    getElement("currentDate").textContent =
        today.toLocaleDateString("en-KE", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

// ============================================
// DASHBOARD DATA
// ============================================

async function loadDashboard() {
    try {
        const [
            records,
            requests,
            borrowings,
            departments
        ] = await Promise.all([
            apiGet("records"),
            apiGet("requests"),
            apiGet("borrowings"),
            apiGet("departments")
        ]);

        allRecords = records;

        const physical = records.filter(
            record => record.recordType === "Physical"
        ).length;

        const digital = records.filter(
            record => record.recordType === "Digital"
        ).length;

        const pending = requests.filter(
            request => request.status === "Pending"
        ).length;

        const borrowed = borrowings.filter(
            item => item.status === "Borrowed"
        ).length;

        getElement("totalRecords").textContent = records.length;
        getElement("physicalRecords").textContent = physical;
        getElement("digitalRecords").textContent = digital;
        getElement("pendingRequests").textContent = pending;
        getElement("borrowedRecords").textContent = borrowed;
        getElement("totalDepartments").textContent = departments.length;

        renderRecentRecords(records);

        setDatabaseStatus(true);

        return {
            records,
            requests,
            borrowings,
            departments
        };

    } catch (error) {
        console.error("Dashboard error:", error);

        setDatabaseStatus(false);

        showToast("Could not load dashboard information.");

        throw error;
    }
}

// ============================================
// RECENT RECORDS
// ============================================

function renderRecentRecords(records) {
    const table = getElement("recentRecordsTable");

    const recent = [...records]
        .sort((a, b) =>
            new Date(b.dateReceived) - new Date(a.dateReceived)
        )
        .slice(0, 5);

    if (recent.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No records have been registered.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = recent.map(record => `
        <tr>
            <td>${escapeHTML(record.reference)}</td>
            <td>${escapeHTML(record.title)}</td>
            <td>${escapeHTML(record.department)}</td>
            <td>${escapeHTML(record.recordType)}</td>
            <td>${escapeHTML(record.status)}</td>
        </tr>
    `).join("");
}

// ============================================
// NAVIGATION
// ============================================

const pageInformation = {
    dashboard: {
        id: "dashboardPage",
        title: "Dashboard"
    },
    records: {
        id: "recordsPage",
        title: "Records Management"
    },
    departments: {
        id: "departmentsPage",
        title: "Departments"
    },
    categories: {
        id: "categoriesPage",
        title: "Record Categories"
    },
    users: {
        id: "usersPage",
        title: "User Management"
    },
    physical: {
        id: "physicalPage",
        title: "Physical Archives"
    },
    digital: {
        id: "digitalPage",
        title: "Digital Archives"
    },
    requests: {
        id: "requestsPage",
        title: "File Requests"
    },
    borrowing: {
        id: "borrowingPage",
        title: "Borrowing and Returns"
    },
    retention: {
        id: "retentionPage",
        title: "Retention and Disposal"
    },
    reports: {
        id: "reportsPage",
        title: "Reports"
    },
    audit: {
        id: "auditPage",
        title: "Audit Logs"
    },
    settings: {
        id: "settingsPage",
        title: "Settings"
    }
};

function navigateTo(page) {
    const selected = pageInformation[page];

    if (!selected) return;

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    getElement(selected.id).classList.add("active");

    const activeLink = document.querySelector(
        `.nav-link[data-page="${page}"]`
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    getElement("pageHeading").textContent = selected.title;

    getElement("sidebar").classList.remove("open");

    loadModuleData(page);
}

async function loadModuleData(page) {
    try {
        switch (page) {
            case "dashboard":
                await loadDashboard();
                break;

            case "records":
                await loadRecords();
                break;

            case "departments":
                await loadDepartments();
                break;

            case "categories":
                await loadCategories();
                break;

            case "users":
                await loadUsers();
                break;

            case "requests":
                await loadRequests();
                break;

            case "borrowing":
                await loadBorrowings();
                break;
        }
    } catch (error) {
        console.error(`Unable to load ${page}:`, error);
    }
}

// ============================================
// RECORDS TABLE
// ============================================

async function loadRecords() {
    const records = await apiGet("records");

    allRecords = records;

    renderRecords(records);
}

function renderRecords(records) {
    const table = getElement("recordsTable");

    if (!records.length) {
        table.innerHTML = `
            <tr><td colspan="7" class="empty-state">
                No records found.
            </td></tr>
        `;
        return;
    }

    table.innerHTML = records.map(record => `
        <tr>
            <td>${escapeHTML(record.reference)}</td>
            <td>${escapeHTML(record.title)}</td>
            <td>${escapeHTML(record.department)}</td>
            <td>${escapeHTML(record.category)}</td>
            <td>${escapeHTML(record.recordType)}</td>
            <td>${escapeHTML(record.status)}</td>
            <td>Management actions will be added in the CRUD phase.</td>
        </tr>
    `).join("");
}

// ============================================
// SEARCH AND FILTER
// ============================================

function filterRecords() {
    const search = getElement("recordSearch").value
        .trim().toLowerCase();

    const filter = getElement("recordFilter").value;

    const filtered = allRecords.filter(record => {
        const searchableText = [
            record.reference,
            record.title,
            record.department,
            record.category
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);

        const matchesType = !filter ||
            record.recordType === filter;

        return matchesSearch && matchesType;
    });

    renderRecords(filtered);
}

// ============================================
// DEPARTMENTS
// ============================================

async function loadDepartments() {
    const departments = await apiGet("departments");

    const table = getElement("departmentsTable");

    table.innerHTML = departments.length
        ? departments.map(department => `
            <tr>
                <td>${escapeHTML(department.name)}</td>
                <td>${escapeHTML(department.code)}</td>
                <td>Management actions will be added in the CRUD phase.</td>
            </tr>
        `).join("")
        : `<tr><td colspan="3" class="empty-state">No departments found.</td></tr>`;
}

// ============================================
// CATEGORIES
// ============================================

async function loadCategories() {
    const categories = await apiGet("categories");

    const table = getElement("categoriesTable");

    table.innerHTML = categories.length
        ? categories.map(category => `
            <tr>
                <td>${escapeHTML(category.name)}</td>
                <td>${escapeHTML(category.code)}</td>
                <td>Management actions will be added in the CRUD phase.</td>
            </tr>
        `).join("")
        : `<tr><td colspan="3" class="empty-state">No categories found.</td></tr>`;
}

// ============================================
// USERS
// ============================================

async function loadUsers() {
    const users = await apiGet("users");

    const table = getElement("usersTable");

    table.innerHTML = users.length
        ? users.map(user => `
            <tr>
                <td>${escapeHTML(user.name)}</td>
                <td>${escapeHTML(user.email)}</td>
                <td>${escapeHTML(user.role)}</td>
                <td>${escapeHTML(user.department)}</td>
                <td>${escapeHTML(user.status)}</td>
                <td>User management actions will be added in the CRUD phase.</td>
            </tr>
        `).join("")
        : `<tr><td colspan="6" class="empty-state">No users found.</td></tr>`;
}

// ============================================
// FILE REQUESTS
// ============================================

async function loadRequests() {
    const requests = await apiGet("requests");

    const table = getElement("requestsTable");

    table.innerHTML = requests.length
        ? requests.map(request => `
            <tr>
                <td>${escapeHTML(request.recordReference)}</td>
                <td>${escapeHTML(request.requestedBy)}</td>
                <td>${escapeHTML(request.requestDate)}</td>
                <td>${escapeHTML(request.status)}</td>
                <td>Approval actions will be added in the requests phase.</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty-state">No requests found.</td></tr>`;
}

// ============================================
// BORROWING AND RETURNS
// ============================================

async function loadBorrowings() {
    const borrowings = await apiGet("borrowings");

    const table = getElement("borrowingTable");

    table.innerHTML = borrowings.length
        ? borrowings.map(item => `
            <tr>
                <td>${escapeHTML(item.recordReference)}</td>
                <td>${escapeHTML(item.borrowedBy)}</td>
                <td>${escapeHTML(item.borrowDate)}</td>
                <td>${escapeHTML(item.returnDate)}</td>
                <td>${escapeHTML(item.status)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty-state">No borrowing records found.</td></tr>`;
}

// ============================================
// EVENT LISTENERS
// ============================================

getElement("loginForm").addEventListener("submit", loginUser);

getElement("logoutButton").addEventListener("click", logoutUser);

getElement("refreshDashboard").addEventListener("click", async () => {
    try {
        await loadDashboard();
        showToast("Dashboard refreshed successfully.");
    } catch (error) {
        showToast("Unable to refresh dashboard.");
    }
});

getElement("recordSearch").addEventListener("input", filterRecords);

getElement("recordFilter").addEventListener("change", filterRecords);

getElement("togglePassword").addEventListener("click", () => {
    const password = getElement("password");
    const icon = getElement("togglePassword").querySelector("i");

    password.type = password.type === "password"
        ? "text"
        : "password";

    icon.classList.toggle("fa-eye");
    icon.classList.toggle("fa-eye-slash");
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        navigateTo(link.dataset.page);
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.goto);
    });
});

document.querySelectorAll("[data-module]").forEach(button => {
    button.addEventListener("click", () => {
        showToast("This management form will be implemented in the CRUD phase.");
    });
});

getElement("openRecordModule").addEventListener("click", () => {
    showToast("The complete record registration form is coming in the CRUD phase.");
});

getElement("menuToggle").addEventListener("click", () => {
    getElement("sidebar").classList.toggle("open");
});

// ============================================
// START APPLICATION
// ============================================

document.addEventListener("DOMContentLoaded", () => {
    updateDate();
    restoreSession();
});

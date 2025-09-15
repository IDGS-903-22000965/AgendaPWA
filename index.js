const db = new Dexie("Agenda Contactos");
db.version(1).stores({ 
    contacts: "++id,name,phone,email" 
});

const addContactBtn = document.querySelector("#add-contact-btn");
const modal = document.querySelector("#contact-modal");
const closeBtn = document.querySelector(".close");
const contactForm = document.querySelector("#contact-form");
const nameInput = document.querySelector("#name-input");
const phoneInput = document.querySelector("#phone-input");
const emailInput = document.querySelector("#email-input");
const saveBtn = document.querySelector("#save-btn");
const cancelBtn = document.querySelector("#cancel-btn");
const contactsList = document.querySelector("#contacts-list");
const searchInput = document.querySelector("#search-input");
const modalTitle = document.querySelector("#modal-title");

let editingContactId = null;

addContactBtn.addEventListener("click", openModal);
closeBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);
contactForm.addEventListener("submit", handleFormSubmit);
searchInput.addEventListener("input", handleSearch);

window.addEventListener("click", (event) => {
    if (event.target === modal) {
        closeModal();
    }
});

function openModal() {
    modal.style.display = "block";
    modalTitle.textContent = "Añadir Contacto";
    editingContactId = null;
    contactForm.reset();
    nameInput.focus();
}

function openEditModal(contact) {
    modal.style.display = "block";
    modalTitle.textContent = "Editar Contacto";
    editingContactId = contact.id;
    
    nameInput.value = contact.name;
    phoneInput.value = contact.phone;
    emailInput.value = contact.email;
    nameInput.focus();
}

 
function closeModal() {
    modal.style.display = "none";
    contactForm.reset();
    editingContactId = null;
}

async function handleFormSubmit(event) {
    event.preventDefault();
    
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim();
    
    if (!name || !phone || !email) {
        alert("Por favor, completa todos los campos");
        return;
    }
    
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert("Por favor, ingresa un correo electrónico válido");
        return;
    }
    
    try {
        if (editingContactId) {
            await db.contacts.update(editingContactId, {
                name: name,
                phone: phone,
                email: email
            });
        } else {
            await db.contacts.add({
                name: name,
                phone: phone,
                email: email
            });
        }
        
        closeModal();
        await displayContacts();
        
    } catch (error) {
        console.error("Error saving contact:", error);
        alert("Error al guardar el contacto");
    }
}

async function displayContacts(contactsToShow = null) {
    try {
        const contacts = contactsToShow || await db.contacts.orderBy('name').toArray();
        
        if (contacts.length === 0) {
            contactsList.innerHTML = `
                <div class="empty-state">
                    <h3>No hay contactos</h3>
                    <p>Haz clic en "Añadir" para agregar tu primer contacto</p>
                </div>
            `;
            return;
        }
        
        contactsList.innerHTML = contacts
            .map(contact => `
                <div class="contact-item" data-id="${contact.id}">
                    <div class="contact-name">${escapeHtml(contact.name)}</div>
                    <div class="contact-phone">${escapeHtml(contact.phone)}</div>
                    <div class="contact-email">${escapeHtml(contact.email)}</div>
                    <div class="contact-actions">
                        <button class="edit-btn" onclick="editContact(${contact.id})">
                            Editar
                        </button>
                        <button class="delete-btn" onclick="deleteContact(${contact.id})">
                            ✕
                        </button>
                    </div>
                </div>
            `)
            .join("");
            
    } catch (error) {
        console.error("Error displaying contacts:", error);
        contactsList.innerHTML = `
            <div class="empty-state">
                <h3>Error al cargar contactos</h3>
                <p>Por favor, recarga la página</p>
            </div>
        `;
    }
}

async function editContact(id) {
    try {
        const contact = await db.contacts.get(id);
        if (contact) {
            openEditModal(contact);
        }
    } catch (error) {
        console.error("Error getting contact:", error);
        alert("Error al cargar el contacto");
    }
}

async function deleteContact(id) {
    if (confirm("¿Estás seguro de que quieres eliminar este contacto?")) {
        try {
            await db.contacts.delete(id);
            await displayContacts();
        } catch (error) {
            console.error("Error deleting contact:", error);
            alert("Error al eliminar el contacto");
        }
    }
}

async function handleSearch() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (!searchTerm) {
        await displayContacts();
        return;
    }
    
    try {
        const allContacts = await db.contacts.toArray();
        const filteredContacts = allContacts.filter(contact => 
            contact.name.toLowerCase().includes(searchTerm) ||
            contact.phone.includes(searchTerm) ||
            contact.email.toLowerCase().includes(searchTerm)
        );
        
        await displayContacts(filteredContacts);
        
    } catch (error) {
        console.error("Error searching contacts:", error);
    }
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
        event.preventDefault();
        openModal();
    }
    
    if (event.key === 'Escape' && modal.style.display === 'block') {
        closeModal();
    }
});

window.addEventListener('load', async () => {
    await displayContacts();
});

window.addEventListener('online', () => {
    console.log('Aplicación online');
});

window.addEventListener('offline', () => {
    console.log('Aplicación offline - los datos se guardan localmente');
});
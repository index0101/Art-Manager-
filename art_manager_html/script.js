// ========================================
// ART MANAGER - Gerenciador de arte
// Gerenciador de Artes com localStorage
// ========================================

// Configurações
const PIX_KEY = 'simuledesign@gmail.com';
const STORAGE_KEY = 'artManagerData';
const CLIENTS_STORAGE_KEY = 'artManagerClients';

// Estado da aplicação
let arts = [];
let clients = [];
let selectedClientForReport = null;

// Elementos do DOM - Clientes
const clientNameInput = document.getElementById('clientName');
const clientEmailInput = document.getElementById('clientEmail');
const addClientBtn = document.getElementById('addClientBtn');
const clientsList = document.getElementById('clientsList');
const clientCount = document.getElementById('clientCount');

// Elementos do DOM - Artes
const artNameInput = document.getElementById('artName');
const artDateInput = document.getElementById('artDate');
const artTypeSelect = document.getElementById('artType');
const artSizeSelect = document.getElementById('artSize');
const customSizeGroup = document.getElementById('customSizeGroup');
const customSizeInput = document.getElementById('customSizeInput');
const artQuantityInput = document.getElementById('artQuantity');
const artValueInput = document.getElementById('artValue');
const artClientSelect = document.getElementById('artClient');
const addBtn = document.getElementById('addBtn');
const itemsList = document.getElementById('itemsList');
const itemCount = document.getElementById('itemCount');
const weekSummary = document.getElementById('weekSummary');

// Elementos do DOM - Tabs e Relatório
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const reportClientSelector = document.getElementById('reportClientSelector');
const monthSelector = document.getElementById('monthSelector');
const weekSelector = document.getElementById('weekSelector');
const reportContent = document.getElementById('reportContent');
const reportSummary = document.getElementById('reportSummary');
const downloadBtn = document.getElementById('downloadBtn');
const noDataMessage = document.getElementById('noDataMessage');

// ========================================
// INICIALIZAÇÃO
// ========================================

function init() {
    loadFromStorage();
    setupEventListeners();
    setTodayDate();
    updateUI();
}

function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    artDateInput.value = today;
}

function setupEventListeners() {
    // Tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Clientes
    addClientBtn.addEventListener('click', addClient);
    clientNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addClient();
    });

    // Formulário
    addBtn.addEventListener('click', addArt);
    artSizeSelect.addEventListener('change', handleSizeChange);
    artNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addArt();
    });

    // Relatório
    reportClientSelector.addEventListener('change', updateMonthSelector);
    monthSelector.addEventListener('change', updateWeekSelector);
    weekSelector.addEventListener('change', updateReportDisplay);
    downloadBtn.addEventListener('click', downloadReport);
}

// ========================================
// GERENCIAMENTO DE ABAS
// ========================================

function switchTab(tabName) {
    // Atualizar botões
    tabBtns.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Atualizar conteúdo
    tabContents.forEach(content => content.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');

    // Atualizar relatório quando abrir
    if (tabName === 'report') {
        populateReportClientSelector();
    }
}

// ========================================
// GERENCIAMENTO DE CLIENTES
// ========================================

function addClient() {
    // Validação
    if (!clientNameInput.value.trim()) {
        alert('Por favor, digite o nome do cliente');
        clientNameInput.focus();
        return;
    }

    // Criar objeto de cliente
    const client = {
        id: Date.now(),
        name: clientNameInput.value.trim(),
        email: clientEmailInput.value.trim() || 'Não informado'
    };

    // Adicionar ao array
    clients.push(client);

    // Salvar e atualizar
    saveClientsToStorage();
    updateUI();
    clearClientForm();

    // Feedback visual
    addClientBtn.textContent = '✓ Cliente Adicionado!';
    addClientBtn.style.background = 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)';
    setTimeout(() => {
        addClientBtn.textContent = '➕ Adicionar Cliente';
        addClientBtn.style.background = '';
    }, 1500);
}

function clearClientForm() {
    clientNameInput.value = '';
    clientEmailInput.value = '';
    clientNameInput.focus();
}

function removeClient(id) {
    if (confirm('Tem certeza que deseja remover este cliente? Todas as artes associadas também serão removidas.')) {
        clients = clients.filter(client => client.id !== id);
        arts = arts.filter(art => art.clientId !== id);
        saveClientsToStorage();
        saveToStorage();
        updateUI();
    }
}

function updateClientsList() {
    clientCount.textContent = clients.length;

    if (clients.length === 0) {
        clientsList.innerHTML = '<p style="opacity: 0.7; text-align: center;">Nenhum cliente cadastrado</p>';
        return;
    }

    clientsList.innerHTML = clients.map(client => {
        const clientArts = arts.filter(art => art.clientId === client.id);
        return `
            <div class="client-card">
                <div class="client-info">
                    <div class="client-name">${client.name}</div>
                    <div class="client-email">${client.email}</div>
                    <div class="client-arts-count">${clientArts.length} arte(s)</div>
                </div>
                <button class="btn-delete-client" onclick="removeClient(${client.id})">🗑️</button>
            </div>
        `;
    }).join('');
}

function updateClientSelects() {
    // Atualizar select de cliente no formulário
    artClientSelect.innerHTML = '<option value="">-- Selecione um cliente --</option>' +
        clients.map(client => `<option value="${client.id}">${client.name}</option>`).join('');

    // Atualizar select de cliente no relatório
    reportClientSelector.innerHTML = '<option value="">-- Selecione um cliente --</option>' +
        clients.map(client => `<option value="${client.id}">${client.name}</option>`).join('');
}

// ========================================
// GERENCIAMENTO DE TAMANHO PERSONALIZADO
// ========================================

function handleSizeChange() {
    if (artSizeSelect.value === 'custom') {
        customSizeGroup.style.display = 'block';
        customSizeInput.focus();
    } else {
        customSizeGroup.style.display = 'none';
        customSizeInput.value = '';
    }
}

// ========================================
// ADICIONAR ARTE
// ========================================

function addArt() {
    // Validação
    if (!artClientSelect.value) {
        alert('Por favor, selecione um cliente');
        artClientSelect.focus();
        return;
    }

    if (!artNameInput.value.trim()) {
        alert('Por favor, digite o nome da arte');
        artNameInput.focus();
        return;
    }

    if (!artDateInput.value) {
        alert('Por favor, selecione a data');
        artDateInput.focus();
        return;
    }

    if (!artQuantityInput.value || artQuantityInput.value < 1) {
        alert('Por favor, digite uma quantidade válida');
        artQuantityInput.focus();
        return;
    }

    if (!artValueInput.value || artValueInput.value < 0) {
        alert('Por favor, digite um valor válido');
        artValueInput.focus();
        return;
    }

    if (artSizeSelect.value === 'custom' && !customSizeInput.value.trim()) {
        alert('Por favor, digite o tamanho personalizado');
        customSizeInput.focus();
        return;
    }

    // Criar objeto de arte
    const art = {
        id: Date.now(),
        clientId: parseInt(artClientSelect.value),
        name: artNameInput.value.trim(),
        date: artDateInput.value,
        type: artTypeSelect.value,
        size: artSizeSelect.value === 'custom' ? customSizeInput.value.trim() : artSizeSelect.value,
        quantity: parseInt(artQuantityInput.value),
        unitValue: parseFloat(artValueInput.value)
    };

    // Adicionar ao array
    arts.push(art);

    // Salvar e atualizar
    saveToStorage();
    updateUI();
    clearForm();

    // Feedback visual
    addBtn.textContent = '✓ Adicionado!';
    addBtn.style.background = 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)';
    setTimeout(() => {
        addBtn.textContent = '➕ Adicionar Arte';
        addBtn.style.background = '';
    }, 1500);
}

function clearForm() {
    artNameInput.value = '';
    artTypeSelect.value = 'banner';
    artSizeSelect.value = '2m';
    customSizeInput.value = '';
    customSizeGroup.style.display = 'none';
    artQuantityInput.value = 1;
    artValueInput.value = 0;
    setTodayDate();
    artNameInput.focus();
}

// ========================================
// REMOVER ARTE
// ========================================

function removeArt(id) {
    if (confirm('Tem certeza que deseja remover esta arte?')) {
        arts = arts.filter(art => art.id !== id);
        saveToStorage();
        updateUI();
    }
}

// ========================================
// ATUALIZAR INTERFACE
// ========================================

function updateUI() {
    updateClientsList();
    updateClientSelects();
    updateItemsList();
    updateWeekSummary();
}

function updateItemsList() {
    itemCount.textContent = arts.length;

    if (arts.length === 0) {
        itemsList.innerHTML = '<p style="opacity: 0.7; text-align: center;">Nenhuma arte adicionada</p>';
        return;
    }

    itemsList.innerHTML = arts.map(art => {
        const client = clients.find(c => c.id === art.clientId);
        const clientName = client ? client.name : 'Cliente desconhecido';
        return `
            <div class="item-card">
                <div class="item-info">
                    <div class="item-name">${art.name}</div>
                    <div class="item-details">
                        <strong>Cliente:</strong> ${clientName}
                    </div>
                    <div class="item-details">
                        ${art.type.charAt(0).toUpperCase() + art.type.slice(1)} - ${art.size}
                    </div>
                    <div class="item-details">
                        ${art.quantity}x R$ ${art.unitValue.toFixed(2)} = R$ ${(art.quantity * art.unitValue).toFixed(2)}
                    </div>
                    <div class="item-date">${formatDate(art.date)}</div>
                </div>
                <button class="btn-delete" onclick="removeArt(${art.id})">🗑️</button>
            </div>
        `;
    }).join('');
}

function updateWeekSummary() {
    const weeks = organizeByWeeks();

    if (weeks.length === 0) {
        weekSummary.innerHTML = '<p style="opacity: 0.7; text-align: center;">Nenhuma arte adicionada</p>';
        return;
    }

    weekSummary.innerHTML = weeks.map(week => `
        <div class="week-card">
            <div class="week-title">Semana ${week.week}: ${week.startDate} a ${week.endDate}</div>
            <div class="week-stats">
                <div class="stat-item">
                    <div class="stat-label">Total de Artes</div>
                    <div class="stat-value">${week.totalItems} und</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Valor Total</div>
                    <div class="stat-value">R$ ${week.totalValue.toFixed(2)}</div>
                </div>
            </div>
        </div>
    `).join('');
}

// ========================================
// ORGANIZAR POR SEMANAS
// ========================================

function organizeByWeeks(clientId = null) {
    const weeks = {};
    const monthDates = {};

    // Filtrar artes por cliente se especificado
    const filteredArts = clientId ? arts.filter(art => art.clientId === parseInt(clientId)) : arts;

    filteredArts.forEach(art => {
        const date = new Date(art.date);
        const day = date.getDate();
        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        let week = 1;
        if (day <= 5) week = 1;
        else if (day <= 12) week = 2;
        else if (day <= 19) week = 3;
        else if (day <= 26) week = 4;
        else week = 5;

        const key = `${year}-${month}-${week}`;

        if (!weeks[key]) {
            weeks[key] = [];
            monthDates[key] = { month, year };
        }

        weeks[key].push(art);
    });

    return Object.entries(weeks)
        .map(([key, weekArts]) => {
            const [year, month, week] = key.split('-').map(Number);
            const { month: m, year: y } = monthDates[key];
            const startDay = (week - 1) * 7 + 1;
            const endDay = Math.min(week * 7, 31);

            return {
                key,
                week,
                month: m,
                year: y,
                startDate: `${String(startDay).padStart(2, '0')} de ${getMonthName(m)} de ${y}`,
                endDate: `${String(endDay).padStart(2, '0')} de ${getMonthName(m)} de ${y}`,
                items: weekArts,
                totalItems: weekArts.reduce((sum, art) => sum + art.quantity, 0),
                totalValue: weekArts.reduce((sum, art) => sum + art.quantity * art.unitValue, 0)
            };
        })
        .sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            if (a.month !== b.month) return a.month - b.month;
            return a.week - b.week;
        });
}

// ========================================
// RELATÓRIO
// ========================================

function populateReportClientSelector() {
    reportClientSelector.innerHTML = '<option value="">-- Selecione um cliente --</option>' +
        clients.map(client => `<option value="${client.id}">${client.name}</option>`).join('');
}

function updateMonthSelector() {
    const selectedClient = reportClientSelector.value;
    selectedClientForReport = selectedClient;
    monthSelector.value = '';
    monthSelector.innerHTML = '<option value="">-- Selecione um mês --</option>';
    weekSelector.value = '';
    weekSelector.innerHTML = '<option value="">-- Selecione uma semana --</option>';

    if (!selectedClient) {
        reportContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }

    const weeks = organizeByWeeks(selectedClient);
    const months = new Set();

    weeks.forEach(week => {
        months.add(`${week.year}-${String(week.month).padStart(2, '0')}`);
    });

    const monthOptions = Array.from(months)
        .sort()
        .map(monthKey => {
            const [year, month] = monthKey.split('-').map(Number);
            return {
                key: monthKey,
                label: `${getMonthName(month)} ${year}`,
                month,
                year
            };
        });

    monthSelector.innerHTML = '<option value="">-- Selecione um mês --</option>' +
        monthOptions.map(m => `<option value="${m.key}">${m.label}</option>`).join('');

    reportContent.style.display = 'none';
    noDataMessage.style.display = 'block';
}

function updateWeekSelector() {
    const selectedMonth = monthSelector.value;
    weekSelector.value = '';
    weekSelector.innerHTML = '<option value="">-- Selecione uma semana --</option>';

    if (!selectedMonth) {
        reportContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }

    const [year, month] = selectedMonth.split('-').map(Number);
    const weeks = organizeByWeeks(selectedClientForReport).filter(w => w.year === year && w.month === month);

    if (weeks.length === 0) {
        reportContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }

    weekSelector.innerHTML = '<option value="">-- Selecione uma semana --</option>' +
        weeks.map(w => `<option value="${w.key}">Semana ${w.week}</option>`).join('');

    reportContent.style.display = 'none';
    noDataMessage.style.display = 'block';
}

function updateReportDisplay() {
    const selectedWeek = weekSelector.value;

    if (!selectedWeek) {
        reportContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }

    const weeks = organizeByWeeks(selectedClientForReport);
    const week = weeks.find(w => w.key === selectedWeek);

    if (!week) {
        reportContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }

    // Gerar relatório
    reportSummary.innerHTML = `
        <div class="report-week-section">
            <div class="report-week-title">Semana ${week.week}: ${week.startDate} a ${week.endDate}</div>
            
            <div class="report-items">
                ${week.items.map(art => `
                    <div class="report-item">
                        <div class="report-item-name">${art.name}</div>
                        <div class="report-item-details">
                            ${art.type.charAt(0).toUpperCase() + art.type.slice(1)} (${art.size}) - 
                            ${art.quantity}x R$ ${art.unitValue.toFixed(2)} = 
                            R$ ${(art.quantity * art.unitValue).toFixed(2)}
                        </div>
                    </div>
                `).join('')}
            </div>

            <div class="report-subtotal">
                Subtotal da Semana ${week.week}: R$ ${week.totalValue.toFixed(2)}
            </div>
        </div>

        <div class="report-final">
            <div class="report-final-row">
                <span>Total de Artes:</span>
                <span>${week.totalItems} und</span>
            </div>
            <div class="report-final-row">
                <span>Valor Final:</span>
                <span>R$ ${week.totalValue.toFixed(2)}</span>
            </div>
        </div>

        <div class="pix-section">
            <div class="pix-label">Pagamento via PIX</div>
            <div class="pix-key">${PIX_KEY}</div>
        </div>
    `;

    reportContent.style.display = 'block';
    noDataMessage.style.display = 'none';
}

// ========================================
// DOWNLOAD JPEG
// ========================================

function downloadReport() {
    const element = reportContent;
    
    if (!element) {
        alert('Nenhum relatório para baixar');
        return;
    }

    // Mostrar feedback SEM mudar o texto (para não aparecer na captura)
    const originalText = downloadBtn.textContent;
    downloadBtn.disabled = true;

    // Criar wrapper com gradiente para captura
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
        background: linear-gradient(135deg, #5b7cfa 0%, #ff6b9d 50%, #00d4ff 100%);
        padding: 2rem;
        width: fit-content;
        display: inline-block;
    `;
    
    // Clonar o conteúdo do relatório
    const clonedContent = element.cloneNode(true);
    wrapper.appendChild(clonedContent);
    
    // Adicionar ao documento temporariamente
    document.body.appendChild(wrapper);

    // Configurações do html2canvas
    const options = {
        backgroundColor: 'transparent',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        windowHeight: wrapper.scrollHeight,
        windowWidth: wrapper.scrollWidth
    };

    html2canvas(wrapper, options)
        .then(canvas => {
            // Remover wrapper do documento
            document.body.removeChild(wrapper);

            // Converter para JPEG
            const link = document.createElement('a');
            const clientName = reportClientSelector.options[reportClientSelector.selectedIndex].text;
            const monthName = monthSelector.options[monthSelector.selectedIndex].text;
            const weekNum = weekSelector.options[weekSelector.selectedIndex].text;
            const filename = `relatorio-${clientName.replace(/\s+/g, '-')}-${monthName.replace(/\s+/g, '-')}-${weekNum.replace(/\s+/g, '-')}.jpg`;
            
            link.href = canvas.toDataURL('image/jpeg', 0.95);
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Restaurar botão
            downloadBtn.textContent = '✅ Download Concluído!';
            downloadBtn.style.background = 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)';
            
            setTimeout(() => {
                downloadBtn.textContent = originalText;
                downloadBtn.style.background = '';
                downloadBtn.disabled = false;
            }, 1500);
        })
        .catch(error => {
            console.error('Erro ao gerar imagem:', error);
            if (document.body.contains(wrapper)) {
                document.body.removeChild(wrapper);
            }
            alert('Erro ao gerar a imagem. Tente novamente.');
            downloadBtn.textContent = originalText;
            downloadBtn.disabled = false;
        });
}

// ========================================
// STORAGE (localStorage)
// ========================================

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arts));
}

function loadFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            arts = JSON.parse(stored);
        } catch (e) {
            console.error('Erro ao carregar dados:', e);
            arts = [];
        }
    }

    const storedClients = localStorage.getItem(CLIENTS_STORAGE_KEY);
    if (storedClients) {
        try {
            clients = JSON.parse(storedClients);
        } catch (e) {
            console.error('Erro ao carregar clientes:', e);
            clients = [];
        }
    }
}

function saveClientsToStorage() {
    localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients));
}

// ========================================
// UTILITÁRIOS
// ========================================

function getMonthName(month) {
    const months = [
        'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
        'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];
    return months[month - 1] || '';
}

function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// ========================================
// INICIAR APLICAÇÃO
// ========================================

document.addEventListener('DOMContentLoaded', init);

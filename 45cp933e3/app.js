const initialItems = [{
  description: '',
  sac: '',
  unit: 'Nos',
  qty: '',
  rate: ''
}];
const initialInvoice = {
  company: 'ANISHA EXPO INTERIOR',
  companyAddress: 'H.No. 229A, Third Floor, Khanpur Village, New Delhi, South Delhi, Delhi — 110062',
  companyGstin: 'GSTIN: 07BYKPS7939D2Z8',
  placeSupply: 'Delhi (07)',
  invoiceNo: 'AB/2026-27/002',
  invoiceDate: '2026-12-18',
  poNumber: '—',
  terms: 'Bank Transfer',
  supply: 'Inter-State (IGST)',
  customer: 'Brennus Projects Pvt. Ltd.',
  customerAddress: 'Khasra no. 136, Near Mount Kailash water plant, Anangpur Village, Faridabad',
  customerState: 'Haryana',
  stateCode: '121003',
  customerGstin: '06AABCB7127Q1ZA',
  project: 'FRANCE EMBASSY',
  bankName: 'AnishaExpointerior',
  accountNo: '92602038455688',
  ifsc: 'UTIB0001360',
  taxRate: 18,
  notes: '1. Payment as per agreed terms; delay may attract interest.\n2. Material & workmanship as per approved design/drawing only.\n3. Any extra work beyond scope will be charged additionally.\n4. Goods/structures remain property of Anisha Expo Interior till full payment.\n5. Subject to Delhi jurisdiction.',
  signatory: 'LAKSHMAN SHARMA'
};
const STORAGE_KEY = 'invoice-studio-line-items-v1';
const ARCHIVE_KEY = 'invoice-studio-saved-invoices-v1';
const DETAILS_KEY = 'invoice-studio-basic-details-v1';
const UNIT_OPTIONS = ['Nos', 'RMT', 'sqm', 'sqft', 'rft', 'days', 'lump sum', 'set', 'job'];
const INFO_FIELDS = [
  ['company', 'Your business name'],
  ['companyAddress', 'Your business address'],
  ['companyGstin', 'Your GSTIN'],
  ['placeSupply', 'Place of supply'],
  ['invoiceNo', 'Invoice number'],
  ['invoiceDate', 'Invoice date', 'date'],
  ['poNumber', 'PO / WO number'],
  ['terms', 'Payment terms'],
  ['supply', 'Supply type'],
  ['customer', 'Customer / bill to'],
  ['customerAddress', 'Customer address'],
  ['customerState', 'Customer state'],
  ['stateCode', 'Customer state code'],
  ['customerGstin', 'Customer GSTIN'],
  ['project', 'Project / site'],
  ['bankName', 'Bank account name'],
  ['accountNo', 'Bank account number'],
  ['ifsc', 'IFSC code'],
  ['taxRate', 'GST rate (%)', 'number'],
  ['signatory', 'Authorized signatory'],
  ['notes', 'Terms & conditions', 'textarea']
];
let invoice = structuredClone(initialInvoice);
let items = structuredClone(initialItems);
let savedInvoices = [];
const currency = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const money = value => currency.format(Number(value) || 0);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[char]);
const safe = value => esc(value || '—');

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) items = saved.map(item => ({
      description: item.description ?? '',
      sac: item.sac ?? '',
      unit: UNIT_OPTIONS.find(unit => unit.toLowerCase() === String(item.unit || 'Nos').toLowerCase()) || 'Nos',
      qty: item.qty ?? '',
      rate: item.rate ?? ''
    }));
  } catch (error) {
    console.warn('Could not load saved line items', error);
  }
  try {
    const details = JSON.parse(localStorage.getItem(DETAILS_KEY));
    if (details && typeof details === 'object') invoice = {
      ...initialInvoice,
      ...details
    };
  } catch (error) {
    console.warn('Could not load invoice details', error);
  }
  try {
    const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY));
    if (Array.isArray(archive)) savedInvoices = archive;
  } catch (error) {
    console.warn('Could not load saved invoices', error);
  }
}

function renderBasicInfo() {
  document.getElementById('basicInfoEditor').innerHTML = INFO_FIELDS.map(([key, label, type = 'text']) => {
    const value = key === 'invoiceDate' && invoice[key] ? invoice[key] : invoice[key] ?? '';
    if (type === 'textarea') return `<label class="field basic-info-field basic-info-wide">${label}<textarea rows="5" data-invoice-field="${key}">${esc(value)}</textarea></label>`;
    return `<label class="field basic-info-field ${key === 'companyAddress' || key === 'customerAddress' ? 'basic-info-wide' : ''}">${label}<input type="${type}" ${type === 'number' ? 'min="0" step="0.01"' : ''} data-invoice-field="${key}" value="${esc(value)}" /></label>`;
  }).join('');
}

function renderSavedInvoices() {
  const container = document.getElementById('savedInvoices');
  const emptyMessage = document.getElementById('emptySavedMessage');
  document.getElementById('savedCount').textContent = `${savedInvoices.length} ${savedInvoices.length === 1 ? 'invoice' : 'invoices'}`;
  document.getElementById('savedHeaderCount').textContent = savedInvoices.length;
  emptyMessage.classList.toggle('hidden', savedInvoices.length > 0);
  container.innerHTML = [...savedInvoices].reverse().map(record => {
    const date = new Date(record.savedAt);
    const dateLabel = Number.isNaN(date.getTime()) ? 'Saved invoice' : date.toLocaleString();
    const lineCount = (record.items || []).filter(item => item.description || item.qty || item.rate || item.sac).length;
    return `<article class="saved-invoice-card rounded-xl border border-slate-200 bg-white p-4"><div class="flex items-start justify-between gap-2"><div><p class="text-sm font-bold text-slate-800">${esc(record.title || 'Invoice')}</p><p class="mt-1 text-xs text-slate-500">${esc(dateLabel)}</p></div><span class="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">${lineCount} ${lineCount === 1 ? 'item' : 'items'}</span></div><div class="mt-4 flex gap-2"><button type="button" data-load-invoice="${esc(record.id)}" class="flex-1 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white transition hover:brightness-110">Load invoice</button><button type="button" data-delete-invoice="${esc(record.id)}" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">Delete</button></div></article>`;
  }).join('');
}

function persistInvoiceArchive() {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(savedInvoices));
    return true;
  } catch (error) {
    console.warn('Could not save invoice archive', error);
    alert('This browser could not save the invoice. Its local storage may be full.');
    return false;
  }
}

function renderItemsEditor() {
  document.getElementById('itemsEditor').innerHTML = items.map((item, index) => {
    const options = UNIT_OPTIONS.map(unit => `<option value="${esc(unit)}" ${item.unit.toLowerCase() === unit.toLowerCase() ? 'selected' : ''}>${esc(unit)}</option>`).join('');
    return `<div class="item-card" data-item="${index}"><div class="mb-2 flex items-center justify-between"><span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Item ${index + 1}</span><button type="button" class="item-remove" data-remove="${index}" aria-label="Remove item ${index + 1}">Remove</button></div><div class="item-card-grid"><label class="item-desc">Description<input data-item-field="description" data-index="${index}" value="${esc(item.description)}" placeholder="Enter item description" /></label><label>Quantity<input type="number" min="0" step="0.01" data-item-field="qty" data-index="${index}" value="${esc(item.qty)}" placeholder="0" /></label><label>Rate<input type="number" min="0" step="0.01" data-item-field="rate" data-index="${index}" value="${esc(item.rate)}" placeholder="0.00" /></label><label>PCS<input data-item-field="sac" data-index="${index}" value="${esc(item.sac)}" placeholder="PCS" /></label><label>Unit<select data-item-field="unit" data-index="${index}">${options}</select></label></div></div>`;
  }).join('');
}

function amountInWords(amount) {
  const rounded = Math.round(amount);
  if (!rounded) return 'ZERO ONLY';
  const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  const underThousand = n => {
    let out = '';
    if (n >= 100) {
      out += `${ones[Math.floor(n / 100)]} HUNDRED `;
      n %= 100;
    }
    if (n >= 20) {
      out += `${tens[Math.floor(n / 10)]} `;
      n %= 10;
    }
    if (n > 0) out += `${ones[n]} `;
    return out;
  };
  let n = rounded,
    result = '';
  for (const [divisor, label] of [
      [10000000, 'CRORE'],
      [100000, 'LAKH'],
      [1000, 'THOUSAND']
    ]) {
    if (n >= divisor) {
      result += `${underThousand(Math.floor(n / divisor))}${label} `;
      n %= divisor;
    }
  }
  result += underThousand(n);
  return result.trim() + ' ONLY';
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-GB');
}

function renderPreview() {
  const taxRate = Math.max(0, Number(invoice.taxRate) || 0);
  const rows = items.map((item, index) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const taxable = qty * rate;
    const tax = taxable * taxRate / 100;
    return {
      item,
      index,
      qty,
      rate,
      taxable,
      tax,
      amount: taxable + tax
    };
  });
  const displayRows = rows;
  const printReservedRows = Array.from({ length: Math.max(0, 6 - displayRows.length) }, (_, index) => `<tr class="print-reserved-row"><td>${displayRows.length + index + 1}</td>${'<td>&nbsp;</td>'.repeat(9)}</tr>`).join('');
  const subtotal = rows.reduce((sum, row) => sum + row.taxable, 0);
  const taxTotal = rows.reduce((sum, row) => sum + row.tax, 0);
  const total = subtotal + taxTotal;
  const rounded = Math.round(total);
  const roundOff = rounded - total;
  const line = (label, value) => `<div class="meta-line"><b>${label}</b><span>: ${value}</span></div>`;
  const interstate = String(invoice.supply).toLowerCase().includes('inter-state');
  document.getElementById('invoicePreview').innerHTML = `<div class="invoice-watermark"><header class="invoice-top"><div class="invoice-mark">AEI<small>ANISHA EXPO INTERIOR</small></div><div><div class="invoice-company-name">${safe(invoice.company)}</div><div class="invoice-tagline">EXHIBITION STANDS · EVENT · INTERIOR</div><div class="invoice-address">${safe(invoice.companyAddress)}</div><div class="invoice-gstin">${safe(invoice.companyGstin)} &nbsp; | &nbsp; ${safe(invoice.placeSupply)}</div></div><div class="recipient-mark">Original for Recipient</div></header><div class="invoice-title">TAX INVOICE</div><div class="invoice-meta"><section><div class="meta-heading">Bill To</div>${line('Name', safe(invoice.customer))}${line('Address', safe(invoice.customerAddress))}${line('State', safe(invoice.customerState))}${line('Code', safe(invoice.stateCode))}${line('GSTIN', safe(invoice.customerGstin))}<div class="meta-line"><b>Project / Exhibition Site</b><span></span></div>${line('Project', safe(invoice.project))}</section><section>${line('Invoice No.', safe(invoice.invoiceNo))}${line('Date', formatDate(invoice.invoiceDate))}${line('P.O./W.O.', safe(invoice.poNumber))}${line('Terms', safe(invoice.terms))}${line('Supply', safe(invoice.supply))}</section></div><table class="preview-table"><thead><tr><th class="col-sno">S.No</th><th class="col-desc">Description of Work / Services</th><th class="col-pcs">PCS</th><th class="col-qty">Qty</th><th class="col-unit">Unit</th><th class="col-rate">Rate ₹</th><th class="col-taxable">Taxable ₹</th><th class="col-gst">GST%</th><th class="col-tax">Tax ₹</th><th class="col-amount">Amount ₹</th></tr></thead><tbody>${displayRows.map(row => `<tr><td>${row.index + 1}</td><td>${esc(row.item.description || '')}</td><td>${esc(row.item.sac || '')}</td><td>${row.qty.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td><td>${esc(row.item.unit || '')}</td><td>${money(row.rate)}</td><td>${money(row.taxable)}</td><td>${taxRate}%</td><td>${money(row.tax)}</td><td>${money(row.amount)}</td></tr>`).join('')}${printReservedRows}</tbody></table><div class="invoice-bottom-grid"><div class="bank-block"><strong>No. of Lines: ${rows.length} &nbsp; Total Qty: ${rows.reduce((sum, row) => sum + row.qty, 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong><br><br><strong>Bank Details (RTGS / NEFT / IMPS)</strong><br>A/c Name: ${safe(invoice.bankName)} &nbsp; | &nbsp; A/c Type: Current<br>Bank: Axis Bank — Uphar Vihar Branch, New Delhi &nbsp; | &nbsp; A/c No: ${safe(invoice.accountNo)} &nbsp; | &nbsp; IFSC: ${safe(invoice.ifsc)}</div><div class="totals-block"><div class="total-row"><span>Taxable Amount</span><span>${money(subtotal)}</span></div><div class="total-row"><span>CGST</span><span>${interstate ? '0.00' : money(taxTotal / 2)}</span></div><div class="total-row"><span>SGST</span><span>${interstate ? '0.00' : money(taxTotal / 2)}</span></div><div class="total-row"><span>IGST</span><span>${interstate ? money(taxTotal) : '0.00'}</span></div><div class="total-row"><span>Round Off</span><span>${roundOff < 0 ? '-' : ''}${money(Math.abs(roundOff))}</span></div><div class="total-row grand"><span>Grand Total ₹</span><span>${money(rounded)}</span></div></div></div><div class="amount-words">Amount In Words : RUPEES ${amountInWords(rounded)}</div><div class="invoice-footer"><div><div class="terms-title">Terms & Conditions :</div><div class="terms-copy">${esc(invoice.notes)}</div></div><div class="signature"><div class="signature-company">For ${safe(invoice.company)}</div><a class="signature-image-link" href="https://imgbb.com/" target="_blank" rel="noopener noreferrer" aria-label="Open the original signature image"><img class="signature-mark" src="https://i.ibb.co/C3KqbZQz/Screenshot-2026-12-20-193153.png" alt="Authorized signature"></a><div class="signature-rule">${safe(invoice.signatory)}</div><div class="signature-caption">Proprietor — Authorized Signatory</div></div></div><div class="invoice-strip">EXHIBITION STALLS &nbsp; · &nbsp; INTERIOR FIT-OUT &nbsp; · &nbsp; EVENT SETUP &nbsp; · &nbsp; TURNKEY PROJECTS</div></div>`;
}

// Keep the live preview at true A4 proportions while scaling it to its panel.
function fitInvoicePreview() {
  const wrap = document.querySelector('.invoice-wrap');
  const paper = document.getElementById('invoicePreview');
  if (!wrap || !paper) return;

  const styles = getComputedStyle(wrap);
  const horizontalSpace = wrap.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
  const scale = Math.min(1, Math.max(0.1, horizontalSpace / 794));
  const verticalSpace = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom)
    + parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth);

  paper.style.transform = `scale(${scale})`;
  paper.style.marginLeft = `${Math.max(0, (horizontalSpace - 794 * scale) / 2)}px`;
  wrap.style.height = `${paper.offsetHeight * scale + verticalSpace}px`;
}

const invoiceWrap = document.querySelector('.invoice-wrap');
if (window.ResizeObserver && invoiceWrap) {
  new ResizeObserver(fitInvoicePreview).observe(invoiceWrap);
} else {
  window.addEventListener('resize', fitInvoicePreview);
}

let saveTimer;

function update() {
  renderPreview();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      localStorage.setItem(DETAILS_KEY, JSON.stringify(invoice));
    } catch (error) {
      console.warn('Could not save invoice changes', error);
    }
    const status = document.getElementById('saveStatus');
    status.classList.remove('hidden');
    setTimeout(() => status.classList.add('hidden'), 1800);
  }, 200);
}

document.getElementById('basicInfoEditor').addEventListener('input', event => {
  const field = event.target.closest('[data-invoice-field]');
  if (!field) return;
  invoice[field.dataset.invoiceField] = field.value;
  update();
});
document.getElementById('itemsEditor').addEventListener('input', event => {
  const field = event.target.closest('[data-item-field]');
  if (!field || !items[field.dataset.index]) return;
  items[Number(field.dataset.index)][field.dataset.itemField] = field.value;
  update();
});
document.getElementById('itemsEditor').addEventListener('change', event => {
  const field = event.target.closest('[data-item-field]');
  if (!field || !items[field.dataset.index]) return;
  items[Number(field.dataset.index)][field.dataset.itemField] = field.value;
  update();
});
document.getElementById('itemsEditor').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  items.splice(Number(button.dataset.remove), 1);
  if (!items.length) items.push({
    description: '',
    sac: '',
    unit: 'Nos',
    qty: '',
    rate: ''
  });
  renderItemsEditor();
  update();
});
document.getElementById('addItemBtn').addEventListener('click', () => {
  items.push({
    description: '',
    sac: '',
    unit: 'Nos',
    qty: '',
    rate: ''
  });
  renderItemsEditor();
  update();
  document.querySelector(`[data-index="${items.length - 1}"][data-item-field="description"]`).focus();
});
function invoiceFileName(extension) {
  const number = String(invoice.invoiceNo || 'invoice').trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '');
  return `${number || 'invoice'}.${extension}`;
}

function nextInvoiceNumber(value) {
  const current = String(value || '').trim();
  const match = current.match(/^(.*?)(\d+)(\D*)$/);
  if (!match) return current;
  const [, prefix, digits, suffix] = match;
  const next = String(BigInt(digits) + 1n).padStart(digits.length, '0');
  return `${prefix}${next}${suffix}`;
}

async function captureInvoice() {
  if (typeof window.html2canvas !== 'function') throw new Error('Invoice image export is unavailable. Check your internet connection and try again.');
  const paper = document.getElementById('invoicePreview');
  const originalTransform = paper.style.transform;
  const originalMargin = paper.style.marginLeft;
  paper.style.transform = 'none';
  paper.style.marginLeft = '0';
  try {
    return await window.html2canvas(paper, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0
    });
  } finally {
    paper.style.transform = originalTransform;
    paper.style.marginLeft = originalMargin;
  }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function createPdfBlob(canvas) {
  if (!window.jspdf?.jsPDF) throw new Error('PDF export is unavailable. Check your internet connection and try again.');
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const margin = 10;
  const pageWidth = 210 - margin * 2;
  const pageHeight = 297 - margin * 2;
  const sliceHeight = Math.floor(canvas.width * pageHeight / pageWidth);
  let y = 0;
  let page = 0;
  while (y < canvas.height) {
    const height = Math.min(sliceHeight, canvas.height - y);
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    pageCanvas.height = height;
    pageCanvas.getContext('2d').drawImage(canvas, 0, y, canvas.width, height, 0, 0, canvas.width, height);
    const image = pageCanvas.toDataURL('image/jpeg', 0.96);
    if (page > 0) pdf.addPage();
    pdf.addImage(image, 'JPEG', margin, margin, pageWidth, height * pageWidth / canvas.width, undefined, 'FAST');
    y += height;
    page += 1;
  }
  return pdf.output('blob');
}

async function saveInvoiceToDevice() {
  const directoryPicker = window.showDirectoryPicker;
  if (typeof directoryPicker !== 'function') {
    const canvas = await captureInvoice();
    saveBlob(await createPdfBlob(canvas), invoiceFileName('pdf'));
    return 'Invoice PDF downloaded. This browser cannot create folders directly, so save it in an “invoice” folder if you need one.';
  }
  const baseFolder = await directoryPicker.call(window, { mode: 'readwrite', startIn: 'downloads' });
  const invoiceFolder = await baseFolder.getDirectoryHandle('invoice', { create: true });
  const canvas = await captureInvoice();
  const blob = await createPdfBlob(canvas);
  const fileHandle = await invoiceFolder.getFileHandle(invoiceFileName('pdf'), { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
  return 'Saved to your invoice folder and to Saved invoices.';
}

function showSaveStatus(message) {
  const status = document.getElementById('saveStatus');
  status.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>${esc(message)}`;
  status.classList.remove('hidden');
  clearTimeout(showSaveStatus.timer);
  showSaveStatus.timer = setTimeout(() => status.classList.add('hidden'), 5000);
}

document.getElementById('saveInvoiceBtn').addEventListener('click', async () => {
  const snapshot = structuredClone(items);
  const now = new Date();
  const taxRate = Math.max(0, Number(invoice.taxRate) || 0);
  const total = snapshot.reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0), 0) * (1 + taxRate / 100);
  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: `${invoice.invoiceNo || 'Invoice'} · ${invoice.customer || 'Customer'} · ₹${money(Math.round(total))}`,
    savedAt: now.toISOString(),
    invoice: structuredClone(invoice),
    items: snapshot
  };
  savedInvoices.push(record);
  if (!persistInvoiceArchive()) {
    savedInvoices.pop();
    return;
  }
  renderSavedInvoices();
  const button = document.getElementById('saveInvoiceBtn');
  button.disabled = true;
  try {
    const result = await saveInvoiceToDevice();
    showSaveStatus(result);
  } catch (error) {
    if (error.name === 'AbortError') {
      showSaveStatus('Saved in Saved invoices. Folder selection was cancelled.');
    } else {
      console.error('Could not save invoice file', error);
      showSaveStatus('Saved in Saved invoices, but the device copy could not be created.');
      alert(error.message || 'Could not save the invoice file.');
    }
  } finally {
    // Keep the saved archive and device copy on the invoice number just saved.
    // Advance the editor only after the save attempt has used that original number.
    invoice.invoiceNo = nextInvoiceNumber(invoice.invoiceNo);
    renderBasicInfo();
    update();
    button.disabled = false;
  }
});
document.getElementById('savedInvoices').addEventListener('click', event => {
  const loadButton = event.target.closest('[data-load-invoice]');
  const deleteButton = event.target.closest('[data-delete-invoice]');
  if (loadButton) {
    const record = savedInvoices.find(saved => saved.id === loadButton.dataset.loadInvoice);
    if (!record) return;
    items = structuredClone(record.items || initialItems).map(item => ({
      description: item.description ?? '',
      sac: item.sac ?? '',
      unit: UNIT_OPTIONS.find(unit => unit.toLowerCase() === String(item.unit || 'Nos').toLowerCase()) || 'Nos',
      qty: item.qty ?? '',
      rate: item.rate ?? ''
    }));
    if (!items.length) items = structuredClone(initialItems);
    invoice = {
      ...initialInvoice,
      ...(record.invoice || {})
    };
    renderBasicInfo();
    renderItemsEditor();
    update();
    closeSavedInvoices();
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
  if (deleteButton) {
    const record = savedInvoices.find(saved => saved.id === deleteButton.dataset.deleteInvoice);
    if (!record || !window.confirm(`Delete saved invoice “${record.title}”?`)) return;
    savedInvoices = savedInvoices.filter(saved => saved.id !== record.id);
    if (persistInvoiceArchive()) renderSavedInvoices();
  }
});
document.querySelectorAll('[data-accordion-trigger]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const targetPanel = document.getElementById(trigger.dataset.accordionTrigger);
    const willOpen = targetPanel.hidden;
    document.querySelectorAll('[data-accordion-trigger]').forEach(otherTrigger => {
      const panel = document.getElementById(otherTrigger.dataset.accordionTrigger);
      const isOpen = otherTrigger === trigger && willOpen;
      panel.hidden = !isOpen;
      otherTrigger.setAttribute('aria-expanded', String(isOpen));
    });
  });
});

const savedDialog = document.getElementById('savedInvoicesDialog');
const savedDialogPanel = savedDialog.querySelector('.saved-dialog-panel');
const savedInvoicesButton = document.getElementById('savedInvoicesBtn');

function closeSavedInvoices() {
  savedDialog.classList.remove('is-open');
  savedDialog.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('dialog-open');
  savedInvoicesButton.focus();
}
savedInvoicesButton.addEventListener('click', () => {
  savedDialog.classList.add('is-open');
  savedDialog.setAttribute('aria-hidden', 'false');
  document.body.classList.add('dialog-open');
  savedDialogPanel.focus();
});
savedDialog.addEventListener('click', event => {
  if (event.target.closest('[data-close-saved]')) closeSavedInvoices();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && savedDialog.classList.contains('is-open')) closeSavedInvoices();
});
const exportButton = document.getElementById('printBtn');
const exportMenu = document.getElementById('exportMenu');

function closeExportMenu() {
  exportMenu.hidden = true;
  exportButton.setAttribute('aria-expanded', 'false');
}

exportButton.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();
  exportMenu.hidden = !exportMenu.hidden;
  exportButton.setAttribute('aria-expanded', String(!exportMenu.hidden));
  if (!exportMenu.hidden) {
    exportMenu.querySelector('[role="menuitem"]')?.focus();
  }
});
exportMenu.addEventListener('click', async event => {
  const option = event.target.closest('[data-export]');
  if (option) event.preventDefault();
  if (!option) return;
  const format = option.dataset.export;
  closeExportMenu();
  if (format === 'print') {
    window.print();
    return;
  }
  option.disabled = true;
  try {
    const canvas = await captureInvoice();
    if (format === 'pdf') {
      saveBlob(await createPdfBlob(canvas), invoiceFileName('pdf'));
    } else {
      const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      const extension = format === 'png' ? 'png' : 'jpg';
      const blob = await new Promise(resolve => canvas.toBlob(resolve, mimeType, format === 'jpeg' ? 0.94 : undefined));
      if (!blob) throw new Error('The invoice image could not be created. Please try again.');
      saveBlob(blob, invoiceFileName(extension));
    }
  } catch (error) {
    console.error('Could not export invoice', error);
    alert(error.message || 'Could not export the invoice.');
  } finally {
    option.disabled = false;
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.export-menu-wrap')) closeExportMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeExportMenu();
});
document.getElementById('resetBtn').addEventListener('click', () => {
  if (!window.confirm('Reset line items to one blank item?')) return;
  items = structuredClone(initialItems);
  renderItemsEditor();
  update();
});
readSaved();
renderBasicInfo();
renderItemsEditor();
renderPreview();
renderSavedInvoices();
fitInvoicePreview();

(() => {
  'use strict';

  const STORAGE_KEY = 'absenku_data_v1';
  const STATUSES = ['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Cuti', 'Libur'];
  const WORKING_STATUSES = new Set(['Hadir', 'Terlambat']);
  const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTH_NAMES_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // Application State
  let state = {
    employees: [],
    attendance: {}, // { [dateStr]: { [empId]: { status, checkIn, checkOut, note } } }
    isDemo: true,
    mode: 'daily', // 'daily' | 'weekly' | 'monthly'
    selectedDate: toDateStr(new Date()),
    selectedMonth: toMonthStr(new Date()),
    search: '',
    statusFilter: 'ALL',
    divisionFilter: 'ALL',
    logEmployeeFilter: 'ALL'
  };

  // DOM Elements
  const el = {
    demoBadge: document.getElementById('demoBadge'),
    saveIndicator: document.getElementById('saveIndicator'),
    saveText: document.getElementById('saveText'),
    btnAddEmployee: document.getElementById('btnAddEmployee'),
    btnExportExcel: document.getElementById('btnExportExcel'),
    btnPrint: document.getElementById('btnPrint'),
    btnResetDemo: document.getElementById('btnResetDemo'),
    printSubtitle: document.getElementById('printSubtitle'),

    metricTotal: document.getElementById('metricTotal'),
    metricTotalSub: document.getElementById('metricTotalSub'),
    metricHadir: document.getElementById('metricHadir'),
    metricHadirSub: document.getElementById('metricHadirSub'),
    metricTerlambat: document.getElementById('metricTerlambat'),
    metricTerlambatSub: document.getElementById('metricTerlambatSub'),
    metricTidakHadir: document.getElementById('metricTidakHadir'),
    metricTidakHadirSub: document.getElementById('metricTidakHadirSub'),
    metricRate: document.getElementById('metricRate'),
    metricLiburSub: document.getElementById('metricLiburSub'),

    modeTabs: document.querySelectorAll('.mode-tab'),
    btnPrevPeriod: document.getElementById('btnPrevPeriod'),
    btnNextPeriod: document.getElementById('btnNextPeriod'),
    btnToday: document.getElementById('btnToday'),
    dailyPickerWrap: document.getElementById('dailyPickerWrap'),
    weeklyPickerWrap: document.getElementById('weeklyPickerWrap'),
    monthlyPickerWrap: document.getElementById('monthlyPickerWrap'),
    datePicker: document.getElementById('datePicker'),
    weekRangeLabel: document.getElementById('weekRangeLabel'),
    monthPicker: document.getElementById('monthPicker'),

    searchInput: document.getElementById('searchInput'),
    statusFilter: document.getElementById('statusFilter'),
    divisionFilter: document.getElementById('divisionFilter'),
    dailyBulkActions: document.getElementById('dailyBulkActions'),
    btnMarkAllPresent: document.getElementById('btnMarkAllPresent'),
    btnMarkAllHoliday: document.getElementById('btnMarkAllHoliday'),

    viewTitle: document.getElementById('viewTitle'),
    viewSubtitle: document.getElementById('viewSubtitle'),
    dailyView: document.getElementById('dailyView'),
    weeklyView: document.getElementById('weeklyView'),
    monthlyView: document.getElementById('monthlyView'),
    dailyTableBody: document.getElementById('dailyTableBody'),
    weeklyTableHead: document.getElementById('weeklyTableHead'),
    weeklyTableBody: document.getElementById('weeklyTableBody'),
    monthlyTableBody: document.getElementById('monthlyTableBody'),
    monthlyLogSubtitle: document.getElementById('monthlyLogSubtitle'),
    logEmployeeFilter: document.getElementById('logEmployeeFilter'),
    monthlyLogBody: document.getElementById('monthlyLogBody'),
    emptyState: document.getElementById('emptyState'),

    employeeModal: document.getElementById('employeeModal'),
    employeeModalTitle: document.getElementById('employeeModalTitle'),
    employeeForm: document.getElementById('employeeForm'),
    empId: document.getElementById('empId'),
    empName: document.getElementById('empName'),
    empCode: document.getElementById('empCode'),
    empRole: document.getElementById('empRole'),
    empDivision: document.getElementById('empDivision'),
    empShiftPreset: document.getElementById('empShiftPreset'),
    empShiftStart: document.getElementById('empShiftStart'),
    empShiftEnd: document.getElementById('empShiftEnd'),

    attendanceModal: document.getElementById('attendanceModal'),
    attendanceForm: document.getElementById('attendanceForm'),
    attEmpId: document.getElementById('attEmpId'),
    attDate: document.getElementById('attDate'),
    attContextInfo: document.getElementById('attContextInfo'),
    attStatus: document.getElementById('attStatus'),
    attCheckIn: document.getElementById('attCheckIn'),
    attCheckOut: document.getElementById('attCheckOut'),
    attNote: document.getElementById('attNote'),

    toastContainer: document.getElementById('toastContainer')
  };

  // Date & Time Utilities
  function toDateStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function toMonthStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function parseDateStr(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDateID(str) {
    const d = parseDateStr(str);
    return `${DAY_NAMES_ID[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatShortDateID(str) {
    const d = parseDateStr(str);
    return `${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()].slice(0, 3)}`;
  }

  function formatMonthID(monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    return `${MONTH_NAMES_ID[m - 1]} ${y}`;
  }

  function addDays(dateStr, delta) {
    const d = parseDateStr(dateStr);
    d.setDate(d.getDate() + delta);
    return toDateStr(d);
  }

  function getWeekDates(dateStr) {
    const d = parseDateStr(dateStr);
    const day = d.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      dates.push(toDateStr(cur));
    }
    return dates;
  }

  function getMonthDates(monthStr) {
    const [y, m] = monthStr.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    const dates = [];
    for (let day = 1; day <= totalDays; day++) {
      dates.push(`${monthStr}-${String(day).padStart(2, '0')}`);
    }
    return dates;
  }

  function timeToMinutes(t) {
    if (!t || !t.includes(':')) return null;
    const [hh, mm] = t.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return hh * 60 + mm;
  }

  function minutesToTime(mins) {
    if (mins === null || Number.isNaN(mins)) return '-';
    const clamped = ((Math.round(mins) % 1440) + 1440) % 1440;
    const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
    const mm = String(clamped % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function addMinutesToTime(t, addMins) {
    const base = timeToMinutes(t);
    if (base === null) return '';
    return minutesToTime(base + addMins);
  }

  function calcDurationMinutes(checkIn, checkOut) {
    const start = timeToMinutes(checkIn);
    const end = timeToMinutes(checkOut);
    if (start === null || end === null) return 0;
    let diff = end - start;
    if (diff < 0) diff += 1440; // handle overnight shift
    return diff;
  }

  function formatDuration(mins) {
    if (!mins || mins <= 0) return '-';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}j ${m}m`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = (name || '').trim().split(/\s+/);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  // Demo Data Generator
  function createDemoData() {
    const employees = [
      { id: 'emp-1', code: 'EMP-001', name: 'Nadia Putri Pratama', role: 'Frontend Engineer', division: 'Teknologi', shiftName: 'Pagi', shiftStart: '08:00', shiftEnd: '17:00' },
      { id: 'emp-2', code: 'EMP-002', name: 'Bima Sakti Wijaya', role: 'Backend Engineer', division: 'Teknologi', shiftName: 'Pagi', shiftStart: '08:00', shiftEnd: '17:00' },
      { id: 'emp-3', code: 'EMP-003', name: 'Siti Rahmawati', role: 'UI/UX Designer', division: 'Produk & Desain', shiftName: 'Fleksibel', shiftStart: '09:00', shiftEnd: '18:00' },
      { id: 'emp-4', code: 'EMP-004', name: 'Andi Kurniawan', role: 'Operasional Lapangan', division: 'Operasional', shiftName: 'Pagi', shiftStart: '08:00', shiftEnd: '17:00' },
      { id: 'emp-5', code: 'EMP-005', name: 'Dewi Lestari', role: 'HR & People Partner', division: 'HRD', shiftName: 'Pagi', shiftStart: '08:00', shiftEnd: '17:00' },
      { id: 'emp-6', code: 'EMP-006', name: 'Reza Mahendra', role: 'Digital Marketing', division: 'Pemasaran', shiftName: 'Fleksibel', shiftStart: '09:00', shiftEnd: '18:00' },
      { id: 'emp-7', code: 'EMP-007', name: 'Tari Wulandari', role: 'Finance & Tax', division: 'Keuangan', shiftName: 'Pagi', shiftStart: '08:00', shiftEnd: '17:00' },
      { id: 'emp-8', code: 'EMP-008', name: 'Fajar Nugroho', role: 'Customer Support', division: 'Operasional', shiftName: 'Siang', shiftStart: '13:00', shiftEnd: '21:00' }
    ];

    const attendance = {};
    const today = new Date();
    const todayStr = toDateStr(today);

    // Populate current month and surrounding week days
    const monthDates = getMonthDates(toMonthStr(today));
    const weekDates = getWeekDates(todayStr);
    const allDates = Array.from(new Set([...monthDates, ...weekDates])).sort();

    const notesLate = ['Macet di tol dalam kota', 'Hujan deras pagi hari', 'Kendala transportasi umum'];
    const notesIzin = ['Urusan administrasi keluarga', 'Izin menghadiri acara sekolah anak'];
    const notesSakit = ['Demam & flu ringan', 'Istirahat sesuai anjuran dokter'];
    const notesCuti = ['Cuti tahunan terjadwal'];

    allDates.forEach((dateStr, dIdx) => {
      const dateObj = parseDateStr(dateStr);
      const dayOfWeek = dateObj.getDay();
      attendance[dateStr] = {};

      employees.forEach((emp, eIdx) => {
        // Sunday is always Libur
        if (dayOfWeek === 0) {
          attendance[dateStr][emp.id] = {
            status: 'Libur',
            checkIn: '',
            checkOut: '',
            note: 'Hari libur mingguan'
          };
          return;
        }

        // Future dates beyond today: default Libur on Saturday or Hadir/scheduled
        if (dateStr > todayStr) {
          if (dayOfWeek === 6) {
            attendance[dateStr][emp.id] = { status: 'Libur', checkIn: '', checkOut: '', note: 'Akhir pekan' };
          }
          return;
        }

        // Saturday: half team Libur, half Hadir
        if (dayOfWeek === 6 && eIdx % 2 === 0) {
          attendance[dateStr][emp.id] = { status: 'Libur', checkIn: '', checkOut: '', note: 'Libur akhir pekan' };
          return;
        }

        const seed = (dIdx * 13 + eIdx * 7) % 20;
        let status = 'Hadir';
        let checkIn = emp.shiftStart;
        let checkOut = emp.shiftEnd;
        let note = '';

        if (seed === 2 || seed === 11) {
          status = 'Terlambat';
          const lateMins = 12 + ((dIdx + eIdx) % 25);
          checkIn = addMinutesToTime(emp.shiftStart, lateMins);
          checkOut = addMinutesToTime(emp.shiftEnd, 10);
          note = notesLate[(dIdx + eIdx) % notesLate.length];
        } else if (seed === 5) {
          status = 'Izin';
          checkIn = '';
          checkOut = '';
          note = notesIzin[(dIdx + eIdx) % notesIzin.length];
        } else if (seed === 9) {
          status = 'Sakit';
          checkIn = '';
          checkOut = '';
          note = notesSakit[(dIdx + eIdx) % notesSakit.length];
        } else if (seed === 16) {
          status = 'Cuti';
          checkIn = '';
          checkOut = '';
          note = notesCuti[0];
        } else {
          // Slight realistic variation around shift start/end
          const earlyOffset = -((dIdx + eIdx) % 10);
          const outOffset = (dIdx + eIdx) % 18;
          checkIn = addMinutesToTime(emp.shiftStart, earlyOffset);
          checkOut = addMinutesToTime(emp.shiftEnd, outOffset);
          if ((dIdx + eIdx) % 5 === 0) note = 'WFO - Kantor Pusat';
        }

        attendance[dateStr][emp.id] = { status, checkIn, checkOut, note };
      });
    });

    return { employees, attendance, isDemo: true };
  }

  // Persistence
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.employees) && parsed.attendance) {
          state.employees = parsed.employees;
          state.attendance = parsed.attendance;
          state.isDemo = Boolean(parsed.isDemo);
          return;
        }
      }
    } catch (err) {
      console.warn('Gagal membaca localStorage:', err);
    }
    const demo = createDemoData();
    state.employees = demo.employees;
    state.attendance = demo.attendance;
    state.isDemo = true;
    saveState(false);
  }

  let saveTimer = null;
  function saveState(showPulse = true) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          employees: state.employees,
          attendance: state.attendance,
          isDemo: state.isDemo
        })
      );
      if (showPulse) {
        el.saveIndicator.classList.add('saving');
        el.saveText.textContent = 'Menyimpan...';
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          el.saveIndicator.classList.remove('saving');
          el.saveText.textContent = 'Tersimpan otomatis';
        }, 450);
      }
    } catch (err) {
      showToast('Gagal menyimpan ke localStorage.', true);
    }
  }

  // Record Helpers
  function getRecord(dateStr, emp) {
    const existing = state.attendance[dateStr]?.[emp.id];
    if (existing) return existing;

    // Default fallback if date has no record yet
    const day = parseDateStr(dateStr).getDay();
    if (day === 0) {
      return { status: 'Libur', checkIn: '', checkOut: '', note: 'Hari libur mingguan' };
    }
    return {
      status: 'Hadir',
      checkIn: emp.shiftStart,
      checkOut: emp.shiftEnd,
      note: ''
    };
  }

  function applyStatusDefaults(emp, currentRecord, newStatus) {
    if (!WORKING_STATUSES.has(newStatus)) {
      return {
        status: newStatus,
        checkIn: '',
        checkOut: '',
        note: currentRecord.note || ''
      };
    }

    let checkIn = currentRecord.checkIn;
    let checkOut = currentRecord.checkOut;

    if (newStatus === 'Hadir') {
      if (!checkIn) checkIn = emp.shiftStart;
      if (!checkOut) checkOut = emp.shiftEnd;
    } else if (newStatus === 'Terlambat') {
      if (!checkIn || checkIn === emp.shiftStart) {
        checkIn = addMinutesToTime(emp.shiftStart, 15);
      }
      if (!checkOut) checkOut = emp.shiftEnd;
    }

    return {
      status: newStatus,
      checkIn,
      checkOut,
      note: currentRecord.note || ''
    };
  }

  function setRecord(dateStr, empId, updated) {
    if (!state.attendance[dateStr]) state.attendance[dateStr] = {};
    state.attendance[dateStr][empId] = { ...updated };
    saveState(true);
  }

  // Filtering
  function getFilteredEmployees() {
    const q = state.search.trim().toLowerCase();
    return state.employees.filter((emp) => {
      const matchesSearch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.code.toLowerCase().includes(q) ||
        emp.division.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q);
      const matchesDiv = state.divisionFilter === 'ALL' || emp.division === state.divisionFilter;
      if (!matchesSearch || !matchesDiv) return false;

      if (state.statusFilter !== 'ALL' && state.mode === 'daily') {
        const rec = getRecord(state.selectedDate, emp);
        return rec.status === state.statusFilter;
      }
      return true;
    });
  }

  function populateDivisionFilter() {
    const divisions = Array.from(new Set(state.employees.map((e) => e.division))).sort();
    const current = state.divisionFilter;
    el.divisionFilter.innerHTML = '<option value="ALL">Semua Divisi</option>';
    divisions.forEach((div) => {
      const opt = document.createElement('option');
      opt.value = div;
      opt.textContent = div;
      el.divisionFilter.appendChild(opt);
    });
    el.divisionFilter.value = divisions.includes(current) ? current : 'ALL';
    state.divisionFilter = el.divisionFilter.value;

    // Also update monthly log employee filter
    const currentLogEmp = state.logEmployeeFilter;
    el.logEmployeeFilter.innerHTML = '<option value="ALL">Semua Karyawan</option>';
    state.employees.forEach((emp) => {
      const opt = document.createElement('option');
      opt.value = emp.id;
      opt.textContent = `${emp.name} (${emp.code})`;
      el.logEmployeeFilter.appendChild(opt);
    });
    el.logEmployeeFilter.value = state.employees.some((e) => e.id === currentLogEmp) ? currentLogEmp : 'ALL';
    state.logEmployeeFilter = el.logEmployeeFilter.value;
  }

  // Metrics Calculation
  function updateMetrics(filteredEmployees) {
    const counts = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Cuti: 0, Libur: 0 };
    let targetDates = [];

    if (state.mode === 'daily') {
      targetDates = [state.selectedDate];
    } else if (state.mode === 'weekly') {
      targetDates = getWeekDates(state.selectedDate);
    } else {
      targetDates = getMonthDates(state.selectedMonth);
    }

    // For status filter in weekly/monthly, count matching records
    filteredEmployees.forEach((emp) => {
      targetDates.forEach((d) => {
        const rec = getRecord(d, emp);
        if (state.statusFilter !== 'ALL' && state.mode !== 'daily' && rec.status !== state.statusFilter) {
          return;
        }
        counts[rec.status] = (counts[rec.status] || 0) + 1;
      });
    });

    const nonHolidayTotal =
      counts.Hadir + counts.Terlambat + counts.Izin + counts.Sakit + counts.Cuti;
    const attendanceRate =
      nonHolidayTotal > 0
        ? Math.round(((counts.Hadir + counts.Terlambat) / nonHolidayTotal) * 100)
        : 0;

    el.metricTotal.textContent = filteredEmployees.length;
    el.metricTotalSub.textContent = `Dari ${state.employees.length} karyawan`;
    el.metricHadir.textContent = counts.Hadir;
    el.metricTerlambat.textContent = counts.Terlambat;
    el.metricTidakHadir.textContent = counts.Izin + counts.Sakit + counts.Cuti;
    el.metricTidakHadirSub.textContent = `${counts.Izin} Izin · ${counts.Sakit} Sakit · ${counts.Cuti} Cuti`;
    el.metricRate.textContent = `${attendanceRate}%`;
    el.metricLiburSub.textContent = `${counts.Libur} Libur`;

    const modeLabel =
      state.mode === 'daily'
        ? `Tanggal ${formatDateID(state.selectedDate)}`
        : state.mode === 'weekly'
          ? `Minggu ${el.weekRangeLabel.textContent}`
          : `Bulan ${formatMonthID(state.selectedMonth)}`;
    el.metricHadirSub.textContent = state.mode === 'daily' ? 'Tepat waktu hari ini' : `Total di periode ini`;
    el.metricTerlambatSub.textContent = state.mode === 'daily' ? 'Melewati jam masuk' : `Total terlambat`;
    el.printSubtitle.textContent = `Mode: ${state.mode.toUpperCase()} · ${modeLabel} · Dicetak pada ${new Date().toLocaleString('id-ID')}`;
  }

  // Rendering Views
  function render() {
    el.demoBadge.classList.toggle('hidden', !state.isDemo);
    populateDivisionFilter();

    // Update period pickers visibility
    el.dailyPickerWrap.classList.toggle('hidden', state.mode !== 'daily');
    el.weeklyPickerWrap.classList.toggle('hidden', state.mode !== 'weekly');
    el.monthlyPickerWrap.classList.toggle('hidden', state.mode !== 'monthly');
    el.dailyBulkActions.classList.toggle('hidden', state.mode !== 'daily');

    el.datePicker.value = state.selectedDate;
    el.monthPicker.value = state.selectedMonth;
    const weekDates = getWeekDates(state.selectedDate);
    el.weekRangeLabel.textContent = `${formatShortDateID(weekDates[0])} – ${formatShortDateID(weekDates[6])}`;

    el.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === state.mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const filtered = getFilteredEmployees();
    updateMetrics(filtered);

    el.dailyView.classList.toggle('hidden', state.mode !== 'daily');
    el.weeklyView.classList.toggle('hidden', state.mode !== 'weekly');
    el.monthlyView.classList.toggle('hidden', state.mode !== 'monthly');

    const isEmpty = filtered.length === 0;
    el.emptyState.classList.toggle('hidden', !isEmpty);

    if (state.mode === 'daily') {
      el.viewTitle.textContent = `Absensi Harian — ${formatDateID(state.selectedDate)}`;
      el.viewSubtitle.textContent = 'Ubah status, jam masuk/pulang, dan catatan langsung pada tabel';
      if (!isEmpty) renderDailyTable(filtered);
      else el.dailyTableBody.innerHTML = '';
    } else if (state.mode === 'weekly') {
      el.viewTitle.textContent = `Rekap Mingguan — ${el.weekRangeLabel.textContent}`;
      el.viewSubtitle.textContent = 'Klik sel hari mana saja untuk mengedit status, jam masuk/pulang, dan catatan';
      if (!isEmpty) renderWeeklyTable(filtered, weekDates);
      else {
        el.weeklyTableHead.innerHTML = '';
        el.weeklyTableBody.innerHTML = '';
      }
    } else {
      el.viewTitle.textContent = `Rekap Bulanan — ${formatMonthID(state.selectedMonth)}`;
      el.viewSubtitle.textContent = 'Ringkasan kehadiran, rata-rata jam masuk/pulang, total jam kerja, dan log harian';
      if (!isEmpty) renderMonthlyView(filtered);
      else {
        el.monthlyTableBody.innerHTML = '';
        el.monthlyLogBody.innerHTML = '';
      }
    }
  }

  function renderDailyTable(employees) {
    const dateStr = state.selectedDate;
    el.dailyTableBody.innerHTML = employees
      .map((emp) => {
        const rec = getRecord(dateStr, emp);
        const isWorking = WORKING_STATUSES.has(rec.status);
        const duration = isWorking ? formatDuration(calcDurationMinutes(rec.checkIn, rec.checkOut)) : '-';

        const statusOptions = STATUSES.map(
          (st) => `<option value="${st}" ${rec.status === st ? 'selected' : ''}>${st}</option>`
        ).join('');

        return `
          <tr data-emp-id="${escapeHtml(emp.id)}">
            <td>
              <div class="emp-cell">
                <div class="emp-avatar">${escapeHtml(getInitials(emp.name))}</div>
                <div>
                  <div class="emp-name">${escapeHtml(emp.name)}</div>
                  <div class="emp-meta">${escapeHtml(emp.code)} · ${escapeHtml(emp.role)} · ${escapeHtml(emp.division)}</div>
                </div>
              </div>
            </td>
            <td><span class="shift-tag">${escapeHtml(emp.shiftStart)} - ${escapeHtml(emp.shiftEnd)}</span></td>
            <td>
              <select class="status-select status-${escapeHtml(rec.status)}" data-action="status" aria-label="Status ${escapeHtml(emp.name)}">
                ${statusOptions}
              </select>
            </td>
            <td>
              ${
                isWorking
                  ? `<input type="time" class="time-input" data-action="checkIn" value="${escapeHtml(rec.checkIn)}" aria-label="Jam Masuk ${escapeHtml(emp.name)}" />`
                  : `<span class="time-empty">-</span>`
              }
            </td>
            <td>
              ${
                isWorking
                  ? `<input type="time" class="time-input" data-action="checkOut" value="${escapeHtml(rec.checkOut)}" aria-label="Jam Pulang ${escapeHtml(emp.name)}" />`
                  : `<span class="time-empty">-</span>`
              }
            </td>
            <td><span class="duration-pill">${duration}</span></td>
            <td>
              <input type="text" class="note-input" data-action="note" value="${escapeHtml(rec.note || '')}" placeholder="Tambah catatan..." aria-label="Catatan ${escapeHtml(emp.name)}" />
            </td>
            <td class="no-print text-right">
              <button type="button" class="btn-table-action" data-action="editEmp" title="Edit data karyawan">Edit</button>
              <button type="button" class="btn-table-action danger" data-action="deleteEmp" title="Hapus karyawan">Hapus</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderWeeklyTable(employees, weekDates) {
    const headCols = weekDates
      .map((d) => {
        const dt = parseDateStr(d);
        const dayShort = DAY_NAMES_ID[dt.getDay()].slice(0, 3);
        return `<th class="text-center">${dayShort}<br><span style="font-weight:500;opacity:.8">${formatShortDateID(d)}</span></th>`;
      })
      .join('');

    el.weeklyTableHead.innerHTML = `
      <tr>
        <th>Karyawan</th>
        ${headCols}
        <th>Ringkasan</th>
      </tr>
    `;

    el.weeklyTableBody.innerHTML = employees
      .map((emp) => {
        const counts = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Cuti: 0, Libur: 0 };
        const cells = weekDates
          .map((d) => {
            const rec = getRecord(d, emp);
            counts[rec.status] = (counts[rec.status] || 0) + 1;
            const dimmed = state.statusFilter !== 'ALL' && rec.status !== state.statusFilter ? 'style="opacity:0.35"' : '';
            const timeLabel = WORKING_STATUSES.has(rec.status)
              ? `${rec.checkIn || '-'} - ${rec.checkOut || '-'}`
              : '-';

            return `
              <td class="text-center" ${dimmed}>
                <button type="button" class="weekly-cell-btn" data-emp-id="${escapeHtml(emp.id)}" data-date="${d}" title="${escapeHtml(rec.note || 'Klik untuk ubah absensi')}">
                  <span class="badge badge-${rec.status.toLowerCase()}">${escapeHtml(rec.status)}</span>
                  <span class="weekly-time">${escapeHtml(timeLabel)}</span>
                </button>
              </td>
            `;
          })
          .join('');

        return `
          <tr>
            <td>
              <div class="emp-cell">
                <div class="emp-avatar">${escapeHtml(getInitials(emp.name))}</div>
                <div>
                  <div class="emp-name">${escapeHtml(emp.name)}</div>
                  <div class="emp-meta">${escapeHtml(emp.division)} · ${escapeHtml(emp.shiftStart)}-${escapeHtml(emp.shiftEnd)}</div>
                </div>
              </div>
            </td>
            ${cells}
            <td>
              <div class="weekly-summary-chips">
                <span class="mini-chip badge-hadir">H:${counts.Hadir}</span>
                <span class="mini-chip badge-terlambat">T:${counts.Terlambat}</span>
                <span class="mini-chip badge-izin">I:${counts.Izin}</span>
                <span class="mini-chip badge-sakit">S:${counts.Sakit}</span>
                <span class="mini-chip badge-cuti">C:${counts.Cuti}</span>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function computeMonthlySummary(employees, monthStr) {
    const monthDates = getMonthDates(monthStr);
    return employees.map((emp) => {
      const counts = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Cuti: 0, Libur: 0 };
      let sumIn = 0;
      let countIn = 0;
      let sumOut = 0;
      let countOut = 0;
      let totalWorkMins = 0;

      monthDates.forEach((d) => {
        const rec = getRecord(d, emp);
        counts[rec.status] = (counts[rec.status] || 0) + 1;
        if (WORKING_STATUSES.has(rec.status)) {
          const mIn = timeToMinutes(rec.checkIn);
          const mOut = timeToMinutes(rec.checkOut);
          if (mIn !== null) {
            sumIn += mIn;
            countIn++;
          }
          if (mOut !== null) {
            sumOut += mOut;
            countOut++;
          }
          totalWorkMins += calcDurationMinutes(rec.checkIn, rec.checkOut);
        }
      });

      const activeDays = counts.Hadir + counts.Terlambat + counts.Izin + counts.Sakit + counts.Cuti;
      const rate = activeDays > 0 ? Math.round(((counts.Hadir + counts.Terlambat) / activeDays) * 100) : 0;

      return {
        emp,
        counts,
        avgIn: countIn > 0 ? minutesToTime(sumIn / countIn) : '-',
        avgOut: countOut > 0 ? minutesToTime(sumOut / countOut) : '-',
        totalWorkMins,
        rate
      };
    });
  }

  function renderMonthlyView(employees) {
    const summaries = computeMonthlySummary(employees, state.selectedMonth);
    el.monthlyTableBody.innerHTML = summaries
      .map(({ emp, counts, avgIn, avgOut, totalWorkMins, rate }) => {
        const totalHours = (totalWorkMins / 60).toFixed(1).replace('.0', '');
        return `
          <tr>
            <td>
              <div class="emp-cell">
                <div class="emp-avatar">${escapeHtml(getInitials(emp.name))}</div>
                <div>
                  <div class="emp-name">${escapeHtml(emp.name)}</div>
                  <div class="emp-meta">${escapeHtml(emp.code)} · ${escapeHtml(emp.division)}</div>
                </div>
              </div>
            </td>
            <td class="text-center"><span class="badge badge-hadir">${counts.Hadir}</span></td>
            <td class="text-center"><span class="badge badge-terlambat">${counts.Terlambat}</span></td>
            <td class="text-center"><span class="badge badge-izin">${counts.Izin}</span></td>
            <td class="text-center"><span class="badge badge-sakit">${counts.Sakit}</span></td>
            <td class="text-center"><span class="badge badge-cuti">${counts.Cuti}</span></td>
            <td class="text-center"><span class="badge badge-libur">${counts.Libur}</span></td>
            <td class="text-center"><strong>${avgIn}</strong></td>
            <td class="text-center"><strong>${avgOut}</strong></td>
            <td class="text-center">${totalHours} jam</td>
            <td class="text-center">
              <div class="rate-bar-wrap">
                <div class="rate-bar"><div class="rate-bar-fill" style="width:${rate}%"></div></div>
                <strong>${rate}%</strong>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    // Render Monthly Log
    const monthDates = getMonthDates(state.selectedMonth);
    const logEmployees =
      state.logEmployeeFilter === 'ALL'
        ? employees
        : employees.filter((e) => e.id === state.logEmployeeFilter);

    const logRows = [];
    monthDates.forEach((d) => {
      logEmployees.forEach((emp) => {
        const rec = getRecord(d, emp);
        if (state.statusFilter !== 'ALL' && rec.status !== state.statusFilter) return;
        const isWorking = WORKING_STATUSES.has(rec.status);
        logRows.push(`
          <tr>
            <td>${escapeHtml(formatDateID(d))}</td>
            <td><strong>${escapeHtml(emp.name)}</strong> <span class="emp-meta">(${escapeHtml(emp.code)})</span></td>
            <td>${escapeHtml(emp.shiftStart)} - ${escapeHtml(emp.shiftEnd)}</td>
            <td><span class="badge badge-${rec.status.toLowerCase()}">${escapeHtml(rec.status)}</span></td>
            <td>${isWorking ? escapeHtml(rec.checkIn || '-') : '-'}</td>
            <td>${isWorking ? escapeHtml(rec.checkOut || '-') : '-'}</td>
            <td>${isWorking ? formatDuration(calcDurationMinutes(rec.checkIn, rec.checkOut)) : '-'}</td>
            <td>${escapeHtml(rec.note || '-')}</td>
          </tr>
        `);
      });
    });

    el.monthlyLogBody.innerHTML =
      logRows.length > 0
        ? logRows.join('')
        : `<tr><td colspan="8" class="text-center" style="padding:24px;color:var(--text-muted)">Tidak ada log yang cocok dengan filter.</td></tr>`;
  }

  // Excel Export using SheetJS (XLSX)
  function exportToExcel() {
    if (typeof XLSX === 'undefined') {
      showToast('Library SheetJS (XLSX) belum termuat. Periksa koneksi internet Anda.', true);
      return;
    }

    const filtered = getFilteredEmployees();
    const targetEmployees = filtered.length > 0 ? filtered : state.employees;
    if (targetEmployees.length === 0) {
      showToast('Tidak ada data karyawan untuk diekspor.', true);
      return;
    }

    const monthStr = state.mode === 'monthly' ? state.selectedMonth : state.selectedDate.slice(0, 7);
    const monthLabel = formatMonthID(monthStr);
    const summaries = computeMonthlySummary(targetEmployees, monthStr);

    // Sheet 1: Rekap Bulanan
    const rekapAoA = [
      ['ABSENKU — REKAP ABSENSI BULANAN'],
      [`Periode: ${monthLabel}`, '', `Diekspor: ${new Date().toLocaleString('id-ID')}`],
      [],
      [
        'No',
        'NIK / ID',
        'Nama Karyawan',
        'Jabatan',
        'Divisi',
        'Shift',
        'Hadir',
        'Terlambat',
        'Izin',
        'Sakit',
        'Cuti',
        'Libur',
        'Rata-rata Jam Masuk',
        'Rata-rata Jam Pulang',
        'Total Jam Kerja',
        'Kehadiran (%)'
      ]
    ];

    summaries.forEach((s, idx) => {
      rekapAoA.push([
        idx + 1,
        s.emp.code,
        s.emp.name,
        s.emp.role,
        s.emp.division,
        `${s.emp.shiftStart} - ${s.emp.shiftEnd}`,
        s.counts.Hadir,
        s.counts.Terlambat,
        s.counts.Izin,
        s.counts.Sakit,
        s.counts.Cuti,
        s.counts.Libur,
        s.avgIn,
        s.avgOut,
        Number((s.totalWorkMins / 60).toFixed(1)),
        `${s.rate}%`
      ]);
    });

    const wsRekap = XLSX.utils.aoa_to_sheet(rekapAoA);
    wsRekap['!cols'] = [
      { wch: 5 }, { wch: 12 }, { wch: 24 }, { wch: 20 }, { wch: 16 }, { wch: 15 },
      { wch: 8 }, { wch: 11 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 },
      { wch: 18 }, { wch: 19 }, { wch: 15 }, { wch: 14 }
    ];

    // Sheet 2: Log Absensi (includes Jam Masuk & Jam Pulang neatly)
    const logAoA = [
      ['ABSENKU — LOG ABSENSI HARIAN'],
      [`Periode: ${monthLabel}`],
      [],
      [
        'Tanggal',
        'Hari',
        'NIK / ID',
        'Nama Karyawan',
        'Divisi',
        'Shift',
        'Status',
        'Jam Masuk',
        'Jam Pulang',
        'Durasi Kerja',
        'Catatan'
      ]
    ];

    const monthDates = getMonthDates(monthStr);
    monthDates.forEach((d) => {
      const dayName = DAY_NAMES_ID[parseDateStr(d).getDay()];
      targetEmployees.forEach((emp) => {
        const rec = getRecord(d, emp);
        const isWorking = WORKING_STATUSES.has(rec.status);
        const checkIn = isWorking ? (rec.checkIn || '-') : '-';
        const checkOut = isWorking ? (rec.checkOut || '-') : '-';
        const dur = isWorking ? formatDuration(calcDurationMinutes(rec.checkIn, rec.checkOut)) : '-';

        logAoA.push([
          d,
          dayName,
          emp.code,
          emp.name,
          emp.division,
          `${emp.shiftStart} - ${emp.shiftEnd}`,
          rec.status,
          checkIn,
          checkOut,
          dur,
          rec.note || '-'
        ]);
      });
    });

    const wsLog = XLSX.utils.aoa_to_sheet(logAoA);
    wsLog['!cols'] = [
      { wch: 13 }, { wch: 10 }, { wch: 12 }, { wch: 24 }, { wch: 16 },
      { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 32 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap Bulanan');
    XLSX.utils.book_append_sheet(wb, wsLog, 'Log Absensi');

    const fileName = `AbsenKu_Rekap_${monthStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`File ${fileName} berhasil diunduh!`);
  }

  // Modals & Notifications
  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  function openEmployeeModal(emp = null) {
    if (emp) {
      el.employeeModalTitle.textContent = 'Edit Data Karyawan';
      el.empId.value = emp.id;
      el.empName.value = emp.name;
      el.empCode.value = emp.code;
      el.empRole.value = emp.role;
      el.empDivision.value = emp.division;
      el.empShiftStart.value = emp.shiftStart;
      el.empShiftEnd.value = emp.shiftEnd;
      el.empShiftPreset.value = 'Custom|08:00|17:00';
      Array.from(el.empShiftPreset.options).forEach((opt) => {
        const [, s, e] = opt.value.split('|');
        if (s === emp.shiftStart && e === emp.shiftEnd && !opt.value.startsWith('Custom')) {
          el.empShiftPreset.value = opt.value;
        }
      });
    } else {
      el.employeeModalTitle.textContent = 'Tambah Karyawan Baru';
      el.employeeForm.reset();
      el.empId.value = '';
      el.empCode.value = `EMP-${String(state.employees.length + 1).padStart(3, '0')}`;
      el.empShiftStart.value = '08:00';
      el.empShiftEnd.value = '17:00';
    }
    openModal(el.employeeModal);
    el.empName.focus();
  }

  function openAttendanceModal(empId, dateStr) {
    const emp = state.employees.find((e) => e.id === empId);
    if (!emp) return;
    const rec = getRecord(dateStr, emp);

    el.attEmpId.value = emp.id;
    el.attDate.value = dateStr;
    el.attContextInfo.textContent = `${emp.name} (${emp.code}) · ${formatDateID(dateStr)} · Shift ${emp.shiftStart} - ${emp.shiftEnd}`;
    el.attStatus.value = rec.status;
    el.attCheckIn.value = rec.checkIn || '';
    el.attCheckOut.value = rec.checkOut || '';
    el.attNote.value = rec.note || '';
    syncAttendanceModalTimeFields();
    openModal(el.attendanceModal);
  }

  function syncAttendanceModalTimeFields() {
    const isWorking = WORKING_STATUSES.has(el.attStatus.value);
    el.attCheckIn.disabled = !isWorking;
    el.attCheckOut.disabled = !isWorking;
    if (!isWorking) {
      el.attCheckIn.value = '';
      el.attCheckOut.value = '';
    }
  }

  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = `toast ${isError ? 'error' : ''}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  // Event Listeners
  function bindEvents() {
    // Mode Switcher
    el.modeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.dataset.mode;
        render();
      });
    });

    // Period Pickers
    el.datePicker.addEventListener('change', (e) => {
      if (e.target.value) {
        state.selectedDate = e.target.value;
        state.selectedMonth = e.target.value.slice(0, 7);
        render();
      }
    });

    el.monthPicker.addEventListener('change', (e) => {
      if (e.target.value) {
        state.selectedMonth = e.target.value;
        render();
      }
    });

    el.btnPrevPeriod.addEventListener('click', () => {
      if (state.mode === 'daily') {
        state.selectedDate = addDays(state.selectedDate, -1);
      } else if (state.mode === 'weekly') {
        state.selectedDate = addDays(state.selectedDate, -7);
      } else {
        const [y, m] = state.selectedMonth.split('-').map(Number);
        const prev = new Date(y, m - 2, 1);
        state.selectedMonth = toMonthStr(prev);
      }
      render();
    });

    el.btnNextPeriod.addEventListener('click', () => {
      if (state.mode === 'daily') {
        state.selectedDate = addDays(state.selectedDate, 1);
      } else if (state.mode === 'weekly') {
        state.selectedDate = addDays(state.selectedDate, 7);
      } else {
        const [y, m] = state.selectedMonth.split('-').map(Number);
        const next = new Date(y, m, 1);
        state.selectedMonth = toMonthStr(next);
      }
      render();
    });

    el.btnToday.addEventListener('click', () => {
      const now = new Date();
      state.selectedDate = toDateStr(now);
      state.selectedMonth = toMonthStr(now);
      render();
    });

    // Filters
    el.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      render();
    });

    el.statusFilter.addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      render();
    });

    el.divisionFilter.addEventListener('change', (e) => {
      state.divisionFilter = e.target.value;
      render();
    });

    el.logEmployeeFilter.addEventListener('change', (e) => {
      state.logEmployeeFilter = e.target.value;
      render();
    });

    // Bulk Actions (Daily)
    el.btnMarkAllPresent.addEventListener('click', () => {
      const filtered = getFilteredEmployees();
      filtered.forEach((emp) => {
        const current = getRecord(state.selectedDate, emp);
        setRecord(state.selectedDate, emp.id, {
          status: 'Hadir',
          checkIn: emp.shiftStart,
          checkOut: emp.shiftEnd,
          note: current.note || ''
        });
      });
      render();
      showToast(`${filtered.length} karyawan ditandai Hadir sesuai shift.`);
    });

    el.btnMarkAllHoliday.addEventListener('click', () => {
      const filtered = getFilteredEmployees();
      filtered.forEach((emp) => {
        const current = getRecord(state.selectedDate, emp);
        setRecord(state.selectedDate, emp.id, {
          status: 'Libur',
          checkIn: '',
          checkOut: '',
          note: current.note || 'Hari libur'
        });
      });
      render();
      showToast(`${filtered.length} karyawan ditandai Libur.`);
    });

    // Daily Table Inline Edits
    el.dailyTableBody.addEventListener('change', (e) => {
      const row = e.target.closest('tr[data-emp-id]');
      if (!row) return;
      const empId = row.dataset.empId;
      const emp = state.employees.find((x) => x.id === empId);
      if (!emp) return;

      const action = e.target.dataset.action;
      const current = getRecord(state.selectedDate, emp);

      if (action === 'status') {
        const updated = applyStatusDefaults(emp, current, e.target.value);
        setRecord(state.selectedDate, empId, updated);
        render();
      } else if (action === 'checkIn') {
        setRecord(state.selectedDate, empId, { ...current, checkIn: e.target.value });
        render();
      } else if (action === 'checkOut') {
        setRecord(state.selectedDate, empId, { ...current, checkOut: e.target.value });
        render();
      } else if (action === 'note') {
        setRecord(state.selectedDate, empId, { ...current, note: e.target.value });
      }
    });

    el.dailyTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const row = btn.closest('tr[data-emp-id]');
      if (!row) return;
      const empId = row.dataset.empId;
      const emp = state.employees.find((x) => x.id === empId);
      if (!emp) return;

      if (btn.dataset.action === 'editEmp') {
        openEmployeeModal(emp);
      } else if (btn.dataset.action === 'deleteEmp') {
        if (confirm(`Hapus karyawan "${emp.name}" beserta seluruh riwayat absensinya?`)) {
          state.employees = state.employees.filter((x) => x.id !== empId);
          Object.keys(state.attendance).forEach((d) => {
            if (state.attendance[d]) delete state.attendance[d][empId];
          });
          saveState(true);
          render();
          showToast(`Karyawan ${emp.name} dihapus.`);
        }
      }
    });

    // Weekly Grid Click -> Quick Edit Modal
    el.weeklyTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('.weekly-cell-btn');
      if (!btn) return;
      openAttendanceModal(btn.dataset.empId, btn.dataset.date);
    });

    // Employee Modal
    el.btnAddEmployee.addEventListener('click', () => openEmployeeModal(null));

    el.empShiftPreset.addEventListener('change', (e) => {
      const [label, start, end] = e.target.value.split('|');
      if (label !== 'Custom') {
        el.empShiftStart.value = start;
        el.empShiftEnd.value = end;
      }
    });

    el.employeeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = el.empId.value.trim();
      const name = el.empName.value.trim();
      const code = el.empCode.value.trim();
      const role = el.empRole.value.trim();
      const division = el.empDivision.value.trim();
      const shiftStart = el.empShiftStart.value || '08:00';
      const shiftEnd = el.empShiftEnd.value || '17:00';

      if (!name || !code || !role || !division) return;

      if (id) {
        const idx = state.employees.findIndex((x) => x.id === id);
        if (idx !== -1) {
          state.employees[idx] = { ...state.employees[idx], name, code, role, division, shiftStart, shiftEnd };
        }
        showToast(`Data ${name} berhasil diperbarui.`);
      } else {
        const newEmp = {
          id: `emp-${Date.now()}`,
          code,
          name,
          role,
          division,
          shiftName: 'Custom',
          shiftStart,
          shiftEnd
        };
        state.employees.push(newEmp);
        showToast(`Karyawan ${name} berhasil ditambahkan.`);
      }

      saveState(true);
      closeModal(el.employeeModal);
      render();
    });

    // Attendance Quick Edit Modal
    el.attStatus.addEventListener('change', () => {
      const emp = state.employees.find((x) => x.id === el.attEmpId.value);
      if (!emp) return;
      const updated = applyStatusDefaults(
        emp,
        { checkIn: el.attCheckIn.value, checkOut: el.attCheckOut.value, note: el.attNote.value },
        el.attStatus.value
      );
      el.attCheckIn.value = updated.checkIn;
      el.attCheckOut.value = updated.checkOut;
      syncAttendanceModalTimeFields();
    });

    el.attendanceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const empId = el.attEmpId.value;
      const dateStr = el.attDate.value;
      const status = el.attStatus.value;
      const isWorking = WORKING_STATUSES.has(status);

      setRecord(dateStr, empId, {
        status,
        checkIn: isWorking ? el.attCheckIn.value : '',
        checkOut: isWorking ? el.attCheckOut.value : '',
        note: el.attNote.value.trim()
      });

      closeModal(el.attendanceModal);
      render();
      showToast('Absensi berhasil diperbarui.');
    });

    // Modal Close Buttons & Backdrop
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.closeModal);
        if (target) closeModal(target);
      });
    });

    [el.employeeModal, el.attendanceModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Export, Print & Reset Demo
    el.btnExportExcel.addEventListener('click', exportToExcel);
    el.btnPrint.addEventListener('click', () => window.print());

    el.btnResetDemo.addEventListener('click', () => {
      if (confirm('Kembalikan seluruh data ke kondisi Demo awal? Perubahan yang Anda buat akan digantikan data demo.')) {
        const demo = createDemoData();
        state.employees = demo.employees;
        state.attendance = demo.attendance;
        state.isDemo = true;
        state.search = '';
        state.statusFilter = 'ALL';
        state.divisionFilter = 'ALL';
        el.searchInput.value = '';
        el.statusFilter.value = 'ALL';
        saveState(true);
        render();
        showToast('Data demo berhasil direset ke kondisi awal.');
      }
    });
  }

  // Initialize
  loadState();
  bindEvents();
  render();
})();

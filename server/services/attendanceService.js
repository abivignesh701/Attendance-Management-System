import { getStore } from '../repositories/memoryStore.js';

export const calculateAttendanceStats = (records = []) => {
  const total = records.length;
  let present = 0;
  let absent = 0;
  let late = 0;

  for (const record of records) {
    if (record.status === 'Present') present += 1;
    else if (record.status === 'Absent') absent += 1;
    else if (record.status === 'Late') late += 1;
  }

  // Late counts as attended in percentage calculation consistently across the app
  const attended = present + late;
  const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

  return { total, present, absent, late, attended, percentage };
};

export const buildMonthlyBreakdown = (records = []) => {
  const monthMap = new Map();

  for (const rec of records) {
    const monthKey = rec.dateKey ? rec.dateKey.slice(0, 7) : String(rec.date).slice(0, 7);
    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, { month: monthKey, present: 0, absent: 0, late: 0, total: 0 });
    }
    const entry = monthMap.get(monthKey);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }

  return Array.from(monthMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      ...m,
      percentage: m.total > 0 ? Number((((m.present + m.late) / m.total) * 100).toFixed(1)) : 0,
    }));
};

export const buildClassBreakdown = (records = []) => {
  const store = getStore();
  const classMap = new Map();

  for (const rec of records) {
    const cId = typeof rec.classId === 'object' ? rec.classId?._id : rec.classId;
    if (!cId) continue;
    if (!classMap.has(cId)) {
      const cls = store.classes.find((c) => c._id === cId);
      classMap.set(cId, {
        classId: cId,
        className: cls?.name || 'Unknown',
        classCode: cls?.code || '-',
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
      });
    }
    const entry = classMap.get(cId);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }

  return Array.from(classMap.values())
    .sort((a, b) => a.className.localeCompare(b.className))
    .map((row) => ({
      ...row,
      percentage: row.total > 0 ? Number((((row.present + row.late) / row.total) * 100).toFixed(1)) : 0,
    }));
};

export const buildDepartmentBreakdown = (records = []) => {
  const store = getStore();
  const deptMap = new Map();

  for (const dept of store.departments) {
    deptMap.set(dept._id, {
      departmentId: dept._id,
      departmentName: dept.name,
      departmentCode: dept.code,
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
    });
  }

  for (const rec of records) {
    const dId = typeof rec.department === 'object' ? rec.department?._id : rec.department;
    if (!dId || !deptMap.has(dId)) continue;
    const entry = deptMap.get(dId);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }

  return Array.from(deptMap.values()).map((row) => ({
    ...row,
    percentage: row.total > 0 ? Number((((row.present + row.late) / row.total) * 100).toFixed(1)) : 0,
  }));
};

const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const formatAttendanceCsv = (records = []) => {
  const headers = [
    'Date',
    'Roll Number',
    'Student Name',
    'Department',
    'Class',
    'Status',
    'Remarks',
    'Marked By',
    'Updated At',
  ];

  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.dateKey || '',
        r.student?.rollNumber || '',
        r.student?.user?.name || '',
        r.department?.name || '',
        r.classId ? `${r.classId.name} (${r.classId.code})` : '',
        r.status || '',
        r.remarks || '',
        r.markedBy?.name || '',
        r.updatedAt ? new Date(r.updatedAt).toISOString() : '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\n');
};

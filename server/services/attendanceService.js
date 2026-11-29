import Attendance from '../models/Attendance.js';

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

  const attended = present + late;
  const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

  return { total, present, absent, late, attended, percentage };
};

export const buildMonthlyBreakdown = (records = []) => {
  const monthMap = new Map();

  for (const rec of records) {
    const monthKey = rec.dateKey ? rec.dateKey.slice(0, 7) : rec.date.toISOString().slice(0, 7);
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

export const buildClassBreakdown = async (matchFilter = {}) => {
  const rows = await Attendance.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$classId',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: 'classes',
        localField: '_id',
        foreignField: '_id',
        as: 'classInfo',
      },
    },
    { $unwind: { path: '$classInfo', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        classId: '$_id',
        className: { $ifNull: ['$classInfo.name', 'Unknown'] },
        classCode: { $ifNull: ['$classInfo.code', '-'] },
        total: 1,
        present: 1,
        absent: 1,
        late: 1,
      },
    },
    { $sort: { className: 1 } },
  ]);

  return rows.map((row) => ({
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

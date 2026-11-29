import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class is required'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Marked-by user is required'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null,
    },
    date: {
      type: Date,
      required: [true, 'Attendance date is required'],
    },
    dateKey: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'dateKey must be in YYYY-MM-DD format'],
    },
    status: {
      type: String,
      enum: {
        values: ['Present', 'Absent', 'Late'],
        message: 'Status must be Present, Absent, or Late',
      },
      required: [true, 'Attendance status is required'],
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [300, 'Remarks cannot exceed 300 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// Prevent duplicate attendance for the same student, class, and date
attendanceSchema.index({ student: 1, classId: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ classId: 1, dateKey: -1 });
attendanceSchema.index({ department: 1, dateKey: -1 });
attendanceSchema.index({ student: 1, dateKey: -1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;

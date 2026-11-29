import mongoose from 'mongoose';

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      trim: true,
      maxlength: [80, 'Class name cannot exceed 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Class code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Class code cannot exceed 30 characters'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null,
    },
    semester: {
      type: Number,
      min: 1,
      max: 12,
      default: 1,
    },
    academicYear: {
      type: String,
      trim: true,
      default: '2026-2027',
    },
  },
  { timestamps: true }
);

classSchema.index({ department: 1 });
classSchema.index({ teacher: 1 });

const ClassModel = mongoose.model('Class', classSchema);
export default ClassModel;

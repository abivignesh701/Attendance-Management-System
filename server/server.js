import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Attendance Management server running on port ${PORT} (in-memory mock store, no database required)`);
});

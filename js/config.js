/* Time4Tables: values you may want to tune. Everything here is safe to edit. */
var T4T = {
  STORE_KEY: 'time4tables-v1',   // where the browser keeps the data. Change it to start everyone fresh
  UNDO_STEPS: 40,                // how many steps back
  TOAST_MS: 8000,                // how long the undo message stays, ms
  MIN_FREE_PER_DAY: 1,           // free periods a teacher should keep on a substitution day
  PROXY_WINDOW_DAYS: 30,         // days counted for "proxies this month"
  MAX_IN_ROW: 3,                 // must rule: same subject in a row for one class
  MAX_LOAD: 28,                  // default weekly limit per teacher, periods

  // How suggested slots are chosen in the timetable. Bigger number = avoided more
  WEIGHT: {
    sameSubjectSameDay: 12,
    preferRuleBroken: 20,
    teacherLongRun: 4,           // third period in a row or more, for the teacher
    teacherDayFull: 6,           // would leave the teacher no free period that day
    dayBalance: 1.5              // spreads a teacher's work over the week
  },

  // One word per idea, used on every screen
  WORDS: {
    job: 'Substitution', proxy: 'Proxy', free: 'Free', brk: 'Break',
    teachers: 'Teachers', classes: 'Classes', subjects: 'Subjects', rooms: 'Rooms', schedule: 'Schedule'
  },

  DAYS: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  D3: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ORD: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']
};
if (typeof module !== 'undefined') module.exports = T4T;

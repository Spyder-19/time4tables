/* The sample school. Invented for testing: no real people.
   js/sample-grid.js holds its finished timetable, checked for clashes */
function sampleSchool() {
  var t = function (id, name, subs, role) {
    return { id: id, name: name, subs: subs, role: role || 'Teacher', off: [], max: 28, status: 'active' };
  };
  var teachers = [
    t('sen', 'Mr Arijit Sen', ['mat'], 'Class teacher 8A'),
    t('sharma', 'Mrs Ritu Sharma', ['mat', 'sci'], 'Class teacher 10A'),
    t('nath', 'Mrs Anjali Nath', ['sci', 'mat'], 'Class teacher 9A'),
    t('rana', 'Mr Vikram Rana', ['sci'], 'Class teacher 8B'),
    t('rao', 'Mr Suresh Rao', ['eng', 'ssc'], 'Class teacher 10B'),
    t('dsouza', 'Mrs Maria D’Souza', ['eng'], 'Teacher'),
    t('kapoor', 'Mr Rohan Kapoor', ['ssc'], 'Teacher'),
    t('iyer', 'Mrs Lakshmi Iyer', ['ssc', 'eng'], 'Class teacher 9B'),
    t('mishra', 'Mrs Sunita Mishra', ['hin', 'ssc'], 'Teacher'),
    t('khan', 'Mr Imran Khan', ['hin'], 'Teacher'),
    t('patil', 'Mrs Vaishali Patil', ['mar', 'hin'], 'Teacher'),
    t('jadhav', 'Mr Nitin Jadhav', ['mar', 'ssc'], 'Teacher'),
    t('mehta', 'Mr Kunal Mehta', ['com', 'mat'], 'Teacher'),
    t('joshi', 'Mrs Neha Joshi', ['pe'], 'Sports teacher'),
    t('kulkarni', 'Mrs Asha Kulkarni', ['art', 'lib'], 'Librarian')
  ];
  var subjects = [
    { id: 'mat', name: 'Maths', n: 7 }, { id: 'sci', name: 'Science', n: 5 },
    { id: 'lab', name: 'Science practical', n: 2, block: 2, room: 'slab', like: 'sci' },
    { id: 'eng', name: 'English', n: 6 }, { id: 'ssc', name: 'Social Science', n: 6 },
    { id: 'hin', name: 'Hindi', n: 5 }, { id: 'mar', name: 'Marathi', n: 5 },
    { id: 'com', name: 'Computers', n: 2, room: 'clab' }, { id: 'pe', name: 'PE', n: 2, room: 'gnd' },
    { id: 'art', name: 'Art', n: 1, room: 'art' }, { id: 'lib', name: 'Library', n: 1, room: 'lib' }
  ];
  var classes = [
    { id: '8A', size: 41, ct: 'sen', room: 'r101' }, { id: '8B', size: 43, ct: 'rana', room: 'r102' },
    { id: '9A', size: 42, ct: 'nath', room: 'r201' }, { id: '9B', size: 40, ct: 'iyer', room: 'r202' },
    { id: '10A', size: 38, ct: 'sharma', room: 'r203' }, { id: '10B', size: 39, ct: 'rao', room: 'r204' }
  ];
  var rooms = [
    { id: 'r101', name: 'Room 101', cap: 45, type: 'Classroom', place: 'Main building, 1st floor' },
    { id: 'r102', name: 'Room 102', cap: 45, type: 'Classroom', place: 'Main building, 1st floor' },
    { id: 'r201', name: 'Room 201', cap: 45, type: 'Classroom', place: 'Main building, 2nd floor' },
    { id: 'r202', name: 'Room 202', cap: 45, type: 'Classroom', place: 'Main building, 2nd floor' },
    { id: 'r203', name: 'Room 203', cap: 45, type: 'Classroom', place: 'Main building, 2nd floor' },
    { id: 'r204', name: 'Room 204', cap: 45, type: 'Classroom', place: 'Main building, 2nd floor' },
    { id: 'slab', name: 'Science Lab', cap: 45, type: 'Lab', place: 'New building, ground floor' },
    { id: 'clab', name: 'Computer Lab', cap: 45, type: 'Lab', place: 'New building, 1st floor' },
    { id: 'gnd', name: 'Ground', cap: 200, type: 'Ground', place: 'Outside' },
    { id: 'art', name: 'Art Room', cap: 45, type: 'Special', place: 'New building, 1st floor' },
    { id: 'lib', name: 'Library', cap: 60, type: 'Special', place: 'Main building, ground floor' }
  ];
  // who teaches what: subject -> teacher for each class, in class order
  var who = {
    mat: ['sen', 'sen', 'sen', 'sharma', 'sharma', 'sharma'],
    sci: ['nath', 'rana', 'nath', 'rana', 'nath', 'rana'],
    lab: ['nath', 'rana', 'nath', 'rana', 'nath', 'rana'],
    eng: ['dsouza', 'rao', 'dsouza', 'rao', 'dsouza', 'rao'],
    ssc: ['kapoor', 'iyer', 'kapoor', 'iyer', 'kapoor', 'iyer'],
    hin: ['mishra', 'mishra', 'mishra', 'khan', 'khan', 'khan'],
    mar: ['patil', 'jadhav', 'patil', 'jadhav', 'patil', 'jadhav'],
    com: ['mehta', 'mehta', 'mehta', 'mehta', 'mehta', 'mehta'],
    pe: ['joshi', 'joshi', 'joshi', 'joshi', 'joshi', 'joshi'],
    art: ['kulkarni', 'kulkarni', 'kulkarni', 'kulkarni', 'kulkarni', 'kulkarni'],
    lib: ['kulkarni', 'kulkarni', 'kulkarni', 'kulkarni', 'kulkarni', 'kulkarni']
  };
  var lessons = [];
  subjects.forEach(function (s) {
    classes.forEach(function (c, i) {
      lessons.push({ id: s.id + '-' + c.id, c: c.id, s: s.id, t: who[s.id][i], n: s.n });
    });
  });
  return {
    name: 'Sunrise Vidyalaya, Mumbai', board: 'State Board', user: 'Madhav Mohite',
    // counts = periods on each day, Monday first
    bell: { start: '08:00', len: 40, breakAfter: 4, breakLen: 20, counts: [7, 7, 7, 7, 7, 7, 0] },
    teachers: teachers, subjects: subjects, classes: classes, rooms: rooms, lessons: lessons,
    rules: [{ id: 'r1', kind: 'classTeacher', must: false }]
  };
}
if (typeof module !== 'undefined') module.exports = sampleSchool;

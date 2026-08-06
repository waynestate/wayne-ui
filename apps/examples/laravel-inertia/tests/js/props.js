/**
 * The Inertia props these pages receive, written out.
 *
 * The shapes here are not invented. `wayneUi` is what
 * WSU\WayneUi\Http\Middleware\HandleWayneUi shares, and
 * tests/Feature/InertiaPropsTest.php asserts the server produces exactly these
 * keys at exactly these levels. If the middleware's shape changes, that test
 * fails and this file has to change with it, which is the only thing keeping a
 * hand-written fixture honest.
 */

const nav = {
  primary: [
    { label: 'Term', url: '/', route: 'registration.*', current: true },
    { label: 'Catalog', url: '/catalog', route: 'catalog.*', current: false },
    { label: 'Advising', url: '/#advising', current: false },
  ],
  sidebar: [
    {
      heading: 'Registration',
      current: true,
      items: [
        { label: 'Select courses', url: '/', route: 'registration.*', icon: 'clipboard-list', current: true },
        { label: 'My schedule', url: '/#schedule', icon: 'calendar', current: false },
        { label: 'Course catalog', url: '/catalog', route: 'catalog.*', icon: 'book-open', current: false },
      ],
    },
    {
      heading: 'Records',
      current: false,
      items: [
        { label: 'Degree progress', url: '/#progress', icon: 'graduation-cap', current: false },
        { label: 'Transcripts', url: '/#transcripts', icon: 'file-text', current: false },
      ],
    },
  ],
  sidebarEnabled: true,
}

const environment = {
  name: 'testing',
  production: false,
  ribbon: true,
  label: 'Testing. Data here is not real',
}

const user = { label: 'ee6515', name: 'Erin Ellis', email: 'ee6515@wayne.edu' }

export const registrationProps = {
  wayneUi: {
    app: {
      name: 'Course Registration',
      title: 'Course Registration | Select courses',
      heading: 'Select courses',
      subheading: 'Winter 2027, registration closes 8 November',
      home: '/',
      template: 'internal',
    },
    user,
    breadcrumbs: [
      { label: 'Home', url: '/', icon: null, current: false },
      { label: 'Registration', url: '/', icon: null, current: false },
      { label: 'Select courses', url: null, icon: null, current: true },
    ],
    nav,
    environment,
  },

  /**
   * The bag Laravel flashes after a failed POST /override, shared by Inertia's
   * middleware as `errors`. The static template shows the Reason field in its
   * error state, so `wsu-field__error` is in the markup contract, and this is the
   * state of a working application in which that class exists.
   */
  errors: {
    reason: 'Tell us why you need this override.',
    advisor: 'Confirm that you have spoken with your advisor.',
  },

  flash: { status: null },

  summary: [
    { label: 'Credits enrolled', value: 12 },
    { label: 'Credits required', value: 15 },
    { label: 'Holds', value: 1 },
    { label: 'Waitlisted', value: 2 },
  ],

  courses: [
    { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
    { course: 'MAT 2010', title: 'Calculus I', credits: 4, seats: '0 of 35', status: 'Closed' },
    { course: 'ENG 3050', title: 'Technical Communication', credits: 3, seats: '4 of 25', status: 'Waitlist' },
    { course: 'HIS 1300', title: 'The American Experience', credits: 3, seats: '22 of 60', status: 'Open' },
  ],

  terms: [
    { value: 'winter-2027', label: 'Winter 2027' },
    { value: 'spring-summer-2027', label: 'Spring/Summer 2027' },
    { value: 'fall-2027', label: 'Fall 2027' },
  ],
}

export const catalogProps = {
  wayneUi: {
    app: {
      name: 'Course Registration',
      title: 'Course Catalog | Computer Science',
      heading: 'Computer Science',
      subheading: 'Winter 2027, 34 courses',
      home: '/',
      template: 'public',
    },
    user,
    breadcrumbs: [
      { label: 'Catalog', url: '/catalog', icon: null, current: false },
      { label: 'Computer Science', url: null, icon: null, current: true },
    ],
    nav,
    environment,
  },

  courses: [
    { course: 'CSC 1100', title: 'Problem Solving and Programming', credits: 3, seats: '31 of 60', status: 'Open' },
    { course: 'CSC 2110', title: 'Computer Science I', credits: 4, seats: '12 of 40', status: 'Open' },
    { course: 'CSC 2200', title: 'Computer Science II', credits: 4, seats: '0 of 35', status: 'Closed' },
    { course: 'CSC 3100', title: 'Data Structures', credits: 4, seats: '4 of 30', status: 'Waitlist' },
  ],

  total: 34,
  page: 1,
  pages: 3,
}

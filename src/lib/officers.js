// The officers in Home's "Meet the officers".
//
// PLACEHOLDERS: the database has no officer profiles yet (position, photo, bio, order), so this list is made up.
// It needs backend work; docs/handoffs/home-redesign.md says what. When that's ready, replace the array with a read
// that returns the same fields, and OfficerList.js keeps working.
const bio = "A few sentences the officer writes: what they study, what they build, and what to ask them about.";

export const officers = [
  { id: 1, name: "Officer name", position: "President", photo: null, bio },
  { id: 2, name: "Officer name", position: "Vice president", photo: null, bio },
  { id: 3, name: "Officer name", position: "Treasurer", photo: null, bio },
];

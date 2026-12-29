import {monday, today} from './utils.js';

export const state = {
  auth: null, db: null, user: null,
  profile: {}, goals: [], sessions: [],
  week: monday(today()), unsub: [],
  show: null, requireLogin: null
};

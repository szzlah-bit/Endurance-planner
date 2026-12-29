import {monday, today} from './utils.js';

export const state = {
  auth: null, db: null, user: null,
  profile: {}, goals: [], sessions: [],
  week: monday(today()), unsub: [],
  since: null, loadSince: null,
  show: null, requireLogin: null
};

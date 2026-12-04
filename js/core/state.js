import {monday,today} from './utils.js';
export const state={auth:null,db:null,user:null,profile:{},goals:[],sessions:[],week:monday(today()),proposal:[],unsub:[],show:null,renderHome:null,renderGoals:null,renderWeek:null,requireLogin:null};
export function refresh(){state.renderHome?.();state.renderGoals?.();state.renderWeek?.();}

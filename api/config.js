import {configuredEndpoint,PUBLIC_ALIAS,json,unconfigured} from '../lib/workspace.js';
export function GET(){return configuredEndpoint()?json({url:PUBLIC_ALIAS,key:'',provider:'google',mode:'google'}):unconfigured()}

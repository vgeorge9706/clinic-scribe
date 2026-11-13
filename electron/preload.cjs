
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('clinicScribe', {
  getAppName: () => 'ClinicScribe',
});

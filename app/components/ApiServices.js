
// src/services/ApiService.js

import axios from 'axios';

// ======================================
// 1. API CONFIGURATION
// ======================================

const ApiService = axios.create({

  // Base API URL
  baseURL: 'https://api.aquacredit.in/9023/api',

  // Request timeout
  timeout: 20000,

  // Default request headers
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});


// ======================================
// 2. REQUEST INTERCEPTOR
// ======================================

ApiService.interceptors.request.use(
  async (config) => {

    // Set headers based on request data
    if (config.data instanceof FormData) {

      // Allow Axios to set multipart boundary automatically
      delete config.headers['Content-Type'];

    } else {

      config.headers['Content-Type'] = 'application/json';
    }

    // Add authentication token here if required
    // const token = await AsyncStorage.getItem('token');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }

    // Request details for debugging
    console.log('========== API REQUEST ==========');
    console.log('METHOD:', config.method?.toUpperCase());
    console.log('URL:', `${config.baseURL}${config.url}`);
    console.log('HEADERS:', config.headers);
    console.log('REQUEST DATA:', config.data);
    console.log('QUERY PARAMS:', config.params);
    console.log('=================================');

    return config;
  },

  (error) => {
    console.log('REQUEST ERROR:', error);
    return Promise.reject(error);
  }
);


// ======================================
// 3. RESPONSE INTERCEPTOR
// ======================================

ApiService.interceptors.response.use(

  (response) => {

    console.log('========== API RESPONSE ==========');
    console.log('STATUS:', response.status);
    console.log('STATUS TEXT:', response.statusText);
    console.log('RESPONSE URL:', response.config.url);
    console.log('RESPONSE HEADERS:', response.headers);
    console.log('RESPONSE DATA:', response.data);
    console.log('==================================');

    return response;
  },

  (error) => {

    console.log('========== API ERROR ==========');

    if (error.response) {

      // Server responded with an error status
      console.log('STATUS:', error.response.status);
      console.log('HEADERS:', error.response.headers);
      console.log('ERROR RESPONSE:', error.response.data);

    } else if (error.request) {

      // Request sent but no response received
      console.log('REQUEST:', error.request);
      console.log('ERROR: No response received from server');

    } else {

      // Error while configuring the request
      console.log('ERROR MESSAGE:', error.message);
    }

    console.log('================================');

    return Promise.reject(error);
  }
);


// ======================================
// 4. EXPORT API SERVICE
// ======================================

export default ApiService;

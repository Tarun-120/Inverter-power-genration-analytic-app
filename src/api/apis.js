import axiosInstance from "./axios";



// Function to make a GET request
export const getData = async (endpoint, pdfDownload) => {
  try {
    const response = await axiosInstance.get(
      endpoint,
      pdfDownload ? { responseType: "blob" } : undefined
    );
    return response.data;
  } catch (error) {
    if (error.response) {
      const data = error.response.data;
      if (typeof data === 'string') throw new Error(data);
      if (data.message) throw new Error(data.message);

      if (typeof data === 'object') {
        const messages = Object.keys(data).map(key => {
          const val = data[key];
          return `${key}: ${Array.isArray(val) ? val.join(', ') : val}`;
        }).join('\n');
        throw new Error(messages || "Server Error");
      }
      throw new Error("Server Error");
    } else if (error.request) {
      throw new Error("Network Error - No response from server");
    } else {
      throw new Error(error.message);
    }
  }
};

// Function to make a POST request
export const postData = async (endpoint, data, pdfDownload) => {
  try {
    const response = await axiosInstance.post(
      endpoint,
      data,
      pdfDownload ? { responseType: "arraybuffer" } : undefined
    );
    return response.data;
  } catch (error) {
    if (error.response) {
      const data = error.response.data;
      if (typeof data === 'string') throw new Error(data);
      if (data.message) throw new Error(data.message);

      // Handle DRF field errors (object of arrays)
      if (typeof data === 'object') {
        const messages = Object.keys(data).map(key => {
          const val = data[key];
          return `${key}: ${Array.isArray(val) ? val.join(', ') : val}`;
        }).join('\n');
        throw new Error(messages || "Server Error");
      }

      throw new Error("Server Error");
    } else if (error.request) {
      throw new Error("Network Error - No response from server");
    } else {
      throw new Error(error.message);
    }
  }
};

// Function to make a PUT request
export const putData = async (endpoint, data, pdfDownload) => {
  try {
    const response = await axiosInstance.put(
      endpoint,
      data,
      pdfDownload ? { responseType: "arraybuffer" } : undefined
    );
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || "Server Error");
    } else if (error.request) {
      throw new Error("Network Error");
    } else {
      throw new Error(error.message);
    }
  }
};

// Function to make a DELETE request
export const deleteData = async (endpoint) => {
  try {
    const response = await axiosInstance.delete(endpoint);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || "Server Error");
    } else if (error.request) {
      throw new Error("Network Error");
    } else {
      throw new Error(error.message);
    }
  }
};
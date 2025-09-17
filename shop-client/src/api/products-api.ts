import axios from "axios";

const api = axios.create({
  baseURL: "/",
});

export const fetchStats = () => {
  console.log("fetchStats: Making API call to /api/products/stats");
  return api.get("/api/products/stats").then(res => {
    console.log("fetchStats: API response received:", res.data);
    return res.data;
  }).catch(err => {
    console.error("fetchStats: API call failed:", err);
    throw err;
  });
};

export const fetchProducts = () =>
  api.get("/api/products")
    .then(res => {
      console.log("API /api/products response:", res.data);
      return res.data.items || res.data;
    })
    .catch(err => {
      console.error("API /api/products error:", err);
      return [];
    });

export const fetchProductById = (id: string) => api.get(`/api/products/${id}`);
export const fetchRelatedProducts = (productId: string) => api.get(`/api/products/${productId}/related`);
export const fetchComments = (productId: string) => api.get(`/api/products/${productId}/comments`);
export const addComment = (productId: string, comment: any) => api.post(`/api/products/${productId}/comments`, comment);
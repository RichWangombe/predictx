import axios from 'axios';

export const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export async function getMarkets() {
  const { data } = await axios.get(`${API}/markets`);
  return data;
}

export async function getPositions(token: string) {
  const { data } = await axios.get(`${API}/positions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

export async function postTrade(token: string, body: any) {
  const { data } = await axios.post(`${API}/trade`, body, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  return data;
}

export async function closePosition(token: string, id: string) {
  const { data } = await axios.post(`${API}/positions/${id}/close`, {}, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

export async function resolvePreview(marketId: string) {
  const { data } = await axios.get(`${API}/oracle/resolve-preview`, { params: { marketId } });
  return data;
}

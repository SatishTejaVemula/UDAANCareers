
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const TOKEN_KEY = "udaan_access_token";

if (!API_BASE_URL) {
  throw new Error(
    "VITE_API_BASE_URL is missing. Check your frontend/.env file."
  );
}

export async function apiRequest(
  endpoint,
  {
    method = "GET",
    body,
    token,
    headers = {},
  } = {}
) {
  const requestHeaders = {
    ...headers,
  };

  // Automatically retrieve the saved authentication token.
  const accessToken =
    token || localStorage.getItem(TOKEN_KEY);

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  // Attach JWT to authenticated requests.
  if (accessToken) {
    requestHeaders.Authorization = `Bearer ${accessToken}`;
  }

  const url = `${API_BASE_URL}${
    endpoint.startsWith("/") ? endpoint : `/${endpoint}`
  }`;

  let response;

  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  } catch (error) {
    throw new Error(
      "Unable to connect to the server. Check whether the backend is running."
    );
  }

  const contentType = response.headers.get("content-type");

  const data = contentType?.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.message || data.error || "API request failed"
        : data || "API request failed";

    // Clear invalid/expired sessions.
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
    }

    throw new Error(message);
  }

  return data;
}

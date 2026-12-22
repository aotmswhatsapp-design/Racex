/**
 * ROYAL CAR ACCESSORIES — Backend API Service Layer
 * Communicates with the Express/Prisma backend (`car-main/backend`) at `/api/v1`
 * (or fallback `http://localhost:4000/api/v1` if served without the `/api` proxy).
 */
(function () {
  "use strict";

  const cfgApi = (window.HUNTERZ_CONFIG && window.HUNTERZ_CONFIG.api) || {};
  let activeBaseUrl = cfgApi.baseUrl || "/api/v1";
  const fallbackBaseUrl = cfgApi.fallbackBaseUrl || "http://localhost:4000/api/v1";

  class ApiClientError extends Error {
    constructor(status, code, message, details) {
      super(message || "Request failed.");
      this.name = "ApiClientError";
      this.status = status;
      this.code = code || "REQUEST_FAILED";
      this.details = Array.isArray(details) ? details : [];
    }
  }

  function buildQuery(params) {
    if (!params) return "";
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        qs.set(key, String(val));
      }
    });
    const str = qs.toString();
    return str ? "?" + str : "";
  }

  async function sendRequest(baseUrl, path, options) {
    const opts = options || {};
    const isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
    const headers = { ...(opts.headers || {}) };
    if (!isFormData && opts.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 15000;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    let res;
    try {
      res = await fetch(baseUrl + path, {
        method: opts.method || "GET",
        headers,
        body: isFormData ? opts.body : opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        credentials: "include",
        ...(controller ? { signal: controller.signal } : {})
      });
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new ApiClientError(408, "REQUEST_TIMEOUT", "Request timed out while contacting the backend API.");
      }
      throw new ApiClientError(0, "NETWORK_ERROR", (err && err.message) || "Network error while contacting the backend API.");
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (res.status === 204) return null;

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const errObj = payload && payload.error ? payload.error : null;
      throw new ApiClientError(
        res.status,
        errObj && errObj.code ? errObj.code : "HTTP_" + res.status,
        errObj && errObj.message ? errObj.message : "Request failed (" + res.status + ").",
        errObj && errObj.details ? errObj.details : []
      );
    }

    if (!isJson) {
      throw new ApiClientError(res.status || 502, "NON_JSON_RESPONSE", "Expected JSON from API.");
    }

    return payload;
  }

  async function request(path, options) {
    try {
      return await sendRequest(activeBaseUrl, path, options);
    } catch (err) {
      const shouldFallback =
        activeBaseUrl !== fallbackBaseUrl &&
        fallbackBaseUrl &&
        err instanceof ApiClientError &&
        (err.status === 404 || err.code === "NON_JSON_RESPONSE");

      if (shouldFallback) {
        const retryResult = await sendRequest(fallbackBaseUrl, path, options);
        activeBaseUrl = fallbackBaseUrl;
        return retryResult;
      }
      throw err;
    }
  }

  const API = {
    ApiClientError,
    getBaseUrl() {
      return activeBaseUrl;
    },

    health() {
      return request("/health");
    },

    products: {
      list(params) {
        return request("/products" + buildQuery(params));
      },
      availability(ids) {
        return request("/products/availability", { method: "POST", body: { ids } });
      },
      getBySlug(slug) {
        return request("/products/" + encodeURIComponent(slug));
      }
    },

    categories: {
      list() {
        return request("/categories");
      }
    },

    coupons: {
      validate(code, base) {
        return request("/coupons/validate", { method: "POST", body: { code, base } });
      }
    },

    settings: {
      storefront() {
        return request("/settings/storefront");
      }
    },

    auth: {
      providers() {
        return request("/auth/providers");
      },
      session() {
        return request("/auth/session");
      },
      me() {
        return request("/auth/me");
      },
      login(credentials) {
        return request("/auth/login", { method: "POST", body: credentials });
      },
      signup(data) {
        return request("/auth/signup", { method: "POST", body: data });
      },
      logout() {
        return request("/auth/logout", { method: "POST" });
      },
      googleStartUrl(nextPath) {
        return activeBaseUrl + "/auth/google/start" + buildQuery({ next: nextPath || "/" });
      }
    },

    enquiries: {
      create(data) {
        return request("/enquiries", { method: "POST", body: data });
      }
    },

    orders: {
      listMine(params) {
        return request("/orders" + buildQuery(params));
      },
      create(data) {
        return request("/orders", { method: "POST", body: data });
      },
      getByCode(code) {
        return request("/orders/" + encodeURIComponent(code));
      }
    },

    admin: {
      summary(params) {
        return request("/admin/summary" + buildQuery(params));
      },
      products: {
        list(params) {
          return request("/admin/products" + buildQuery(params));
        },
        create(data) {
          return request("/admin/products", { method: "POST", body: data });
        },
        update(id, data) {
          return request("/admin/products/" + encodeURIComponent(id), { method: "PATCH", body: data });
        },
        remove(id) {
          return request("/admin/products/" + encodeURIComponent(id), { method: "DELETE" });
        },
        bulk(ids, action) {
          return request("/admin/products/bulk", { method: "POST", body: { ids, action } });
        },
        bulkDelete(ids) {
          return request("/admin/products/bulk-delete", { method: "POST", body: { ids } });
        }
      },
      categories: {
        list() {
          return request("/admin/categories");
        },
        create(data) {
          return request("/admin/categories", { method: "POST", body: data });
        },
        update(id, data) {
          return request("/admin/categories/" + encodeURIComponent(id), { method: "PATCH", body: data });
        },
        remove(id) {
          return request("/admin/categories/" + encodeURIComponent(id), { method: "DELETE" });
        }
      },
      coupons: {
        list(params) {
          return request("/admin/coupons" + buildQuery(params));
        },
        create(data) {
          return request("/admin/coupons", { method: "POST", body: data });
        },
        update(id, data) {
          return request("/admin/coupons/" + encodeURIComponent(id), { method: "PATCH", body: data });
        },
        remove(id) {
          return request("/admin/coupons/" + encodeURIComponent(id), { method: "DELETE" });
        }
      },
      customers: {
        list(params) {
          return request("/admin/customers" + buildQuery(params));
        },
        getById(id) {
          return request("/admin/customers/" + encodeURIComponent(id));
        }
      },
      settings: {
        get() {
          return request("/admin/settings");
        },
        update(data) {
          return request("/admin/settings", { method: "PATCH", body: data });
        }
      },
      uploads: {
        upload(files, folder) {
          const fd = new FormData();
          for (const file of files) {
            fd.append("files", file);
          }
          return request("/admin/uploads" + buildQuery({ folder: folder || "products" }), {
            method: "POST",
            body: fd
          });
        },
        remove(path) {
          return request("/admin/uploads" + buildQuery({ path }), { method: "DELETE" });
        }
      },
      orders: {
        list(params) {
          return request("/admin/orders" + buildQuery(params));
        },
        create(data) {
          return request("/admin/orders", { method: "POST", body: data });
        },
        getById(id) {
          return request("/admin/orders/" + encodeURIComponent(id));
        },
        updateStatus(id, status) {
          return request("/admin/orders/" + encodeURIComponent(id), {
            method: "PATCH",
            body: { status }
          });
        }
      },
      enquiries: {
        list(params) {
          return request("/admin/enquiries" + buildQuery(params));
        },
        update(id, data) {
          return request("/admin/enquiries/" + encodeURIComponent(id), {
            method: "PATCH",
            body: data
          });
        }
      }
    }
  };

  window.ROYAL_API = API;
  window.HUNTERZ_API = API;
})();

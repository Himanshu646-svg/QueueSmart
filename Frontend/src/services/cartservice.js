
import { API_URL } from "./config.js";

const CART_API_URL = `${API_URL}/api/cart`;

async function request(path, options = {}) {
    const response = await fetch(`${CART_API_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
        credentials: "include",
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Cart request failed");
    }

    return data;
}

export async function addToCart(barcode) {
    return request("/items", {
        method: "POST",
        body: JSON.stringify({ barcode }),
    });
}

export async function getCart() {
    const data = await request("/items");
    return {
        items: data.items ?? data.cart?.items ?? [],
        total: data.total ?? 0,
    };
}

export async function updateCartItem(productId, quantity) {
    return request(`/items/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
    });
}

export async function removeCartItem(productId) {
    return request(`/items/${encodeURIComponent(productId)}`, {
        method: "DELETE",
    });
}

export async function clearCart() {
    return request("/clear", { method: "DELETE" });
}

export async function validateCart() {
    return request("/validate", {
        method: "POST",
        body: JSON.stringify({}),
    });
}

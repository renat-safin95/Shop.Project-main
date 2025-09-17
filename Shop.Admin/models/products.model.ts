import { IProduct, IProductFilterPayload } from "@Shared/types";
import { IProductEditData } from "../types";
import { initDataBase } from "../../Server/services/db";

export async function getProducts(): Promise<IProduct[]> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    const [rows] = await connection.query("SELECT * FROM products");
    const [commentRows] = await connection.query("SELECT * FROM comments");
    const [imageRows] = await connection.query("SELECT * FROM images");

    const products = (rows as any[]).map(product => ({
      id: product.product_id,
      title: product.title,
      description: product.description,
      price: product.price,
      images: (imageRows as any[]).filter(img => img.product_id === product.product_id),
      thumbnail: (imageRows as any[]).find(img => img.product_id === product.product_id && img.main),
      comments: (commentRows as any[]).filter(comment => comment.product_id === product.product_id)
    }));

    return products;
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}

export async function searchProducts(
  filter: IProductFilterPayload
): Promise<IProduct[]> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    let query = "SELECT * FROM products WHERE 1=1";
    const params: any[] = [];

    if (filter.title) {
      query += " AND title LIKE ?";
      params.push(`%${filter.title}%`);
    }
    if (filter.description) {
      query += " AND description LIKE ?";
      params.push(`%${filter.description}%`);
    }
    if (filter.priceFrom) {
      query += " AND price >= ?";
      params.push(Number(filter.priceFrom));
    }
    if (filter.priceTo) {
      query += " AND price <= ?";
      params.push(Number(filter.priceTo));
    }

    const [rows] = await connection.query(query, params);
    const [commentRows] = await connection.query("SELECT * FROM comments");
    const [imageRows] = await connection.query("SELECT * FROM images");

    const products = (rows as any[]).map(product => ({
      id: product.product_id,
      title: product.title,
      description: product.description,
      price: product.price,
      images: (imageRows as any[]).filter(img => img.product_id === product.product_id),
      thumbnail: (imageRows as any[]).find(img => img.product_id === product.product_id && img.main),
      comments: (commentRows as any[]).filter(comment => comment.product_id === product.product_id)
    }));

    return products;
  } catch (error) {
    console.error("Error searching products:", error);
    return [];
  }
}

export async function getProduct(
  id: string
): Promise<IProduct | null> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    const [productRows] = await connection.query("SELECT * FROM products WHERE product_id = ?", [id]);
    if (!productRows || (productRows as any[]).length === 0) {
      return null;
    }

    const product = (productRows as any[])[0];

    const [relatedRows] = await connection.query(
      "SELECT p.* FROM products p JOIN RelatedProducts rp ON p.product_id = rp.related_product_id WHERE rp.product_id = ?",
      [id]
    );

    const [commentRows] = await connection.query("SELECT * FROM comments WHERE product_id = ?", [id]);

    const [imageRows] = await connection.query("SELECT * FROM images WHERE product_id = ?", [id]);

    const relatedProducts = (relatedRows as any[]).map(p => ({
      id: p.product_id,
      title: p.title,
      description: p.description,
      price: p.price
    }));

    return {
      id: product.product_id,
      title: product.title,
      description: product.description,
      price: product.price,
      related: relatedProducts,
      comments: (commentRows as any[]).map(c => ({
        id: c.comment_id,
        productId: c.product_id,
        name: c.name,
        email: c.email,
        body: c.body
      })),
      images: (imageRows as any[]).map(img => ({
        id: img.image_id,
        productId: img.product_id,
        url: img.url,
        main: img.main
      })),
      thumbnail: (imageRows as any[]).find(img => img.main)
    };
  } catch (e) {
    console.error("Error fetching product:", e);
    return null;
  }
}

export async function getRelatedProducts(productId: string): Promise<IProduct[]> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    const [relatedRows] = await connection.query(
      "SELECT p.* FROM products p JOIN RelatedProducts rp ON p.product_id = rp.related_product_id WHERE rp.product_id = ?",
      [productId]
    );

    return (relatedRows as any[]).map(p => ({
      id: p.product_id,
      title: p.title,
      description: p.description,
      price: p.price
    }));
  } catch (error) {
    console.error("Error fetching related products:", error);
    return [];
  }
}

export async function addRelatedProducts(productId: string, relatedIds: string[]): Promise<void> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    for (const relatedId of relatedIds) {
      try {
        await connection.query(
          "INSERT INTO RelatedProducts (product_id, related_product_id) VALUES (?, ?)",
          [productId, relatedId]
        );
        await connection.query(
          "INSERT INTO RelatedProducts (product_id, related_product_id) VALUES (?, ?)",
          [relatedId, productId]
        );
      } catch (e: any) {
        if (e.code !== 'ER_DUP_ENTRY') {
          throw e;
        }
      }
    }
  } catch (error) {
    console.error("Error adding related products:", error);
    throw error;
  }
}

export async function removeRelatedProducts(productId: string, relatedIds: string[]): Promise<void> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    for (const relatedId of relatedIds) {
      await connection.query(
        "DELETE FROM RelatedProducts WHERE product_id = ? AND related_product_id = ?",
        [productId, relatedId]
      );
      await connection.query(
        "DELETE FROM RelatedProducts WHERE product_id = ? AND related_product_id = ?",
        [relatedId, productId]
      );
    }
  } catch (error) {
    console.error("Error removing related products:", error);
    throw error;
  }
}

export async function removeProduct(id: string): Promise<void> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    await connection.query("DELETE FROM RelatedProducts WHERE product_id = ? OR related_product_id = ?", [id, id]);

    await connection.query("DELETE FROM comments WHERE product_id = ?", [id]);

    await connection.query("DELETE FROM images WHERE product_id = ?", [id]);

    await connection.query("DELETE FROM products WHERE product_id = ?", [id]);
  } catch (error) {
    console.error("Error removing product:", error);
    throw error;
  }
}

function splitNewImages(str = ""): string[] {
  return str
    .split(/\r\n|,/g)
    .map(url => url.trim())
    .filter(url => url);
}

function compileIdsToRemove(data: string | string[]): string[] {
  if (typeof data === "string") return [data];
  return data;
}

export async function updateProduct(
  productId: string,
  formData: IProductEditData
): Promise<IProduct | null> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    const [productRows] = await connection.query("SELECT * FROM products WHERE product_id = ?", [productId]);
    if (!productRows || (productRows as any[]).length === 0) {
      return null;
    }

    const currentProduct = (productRows as any[])[0];

    await connection.query(
      "UPDATE products SET title = ?, description = ?, price = ? WHERE product_id = ?",
      [formData.title, formData.description, Number(formData.price), productId]
    );

    if (formData.relatedToRemove) {
      const relatedIdsToRemove = compileIdsToRemove(formData.relatedToRemove);
      for (const relatedId of relatedIdsToRemove) {
        await connection.query(
          "DELETE FROM RelatedProducts WHERE product_id = ? AND related_product_id = ?",
          [productId, relatedId]
        );
        await connection.query(
          "DELETE FROM RelatedProducts WHERE product_id = ? AND related_product_id = ?",
          [relatedId, productId]
        );
      }
    }

    if (formData.relatedToAdd) {
      const relatedIdsToAdd = compileIdsToRemove(formData.relatedToAdd);
      for (const relatedId of relatedIdsToAdd) {
        try {
          await connection.query(
            "INSERT INTO RelatedProducts (product_id, related_product_id) VALUES (?, ?)",
            [productId, relatedId]
          );
          await connection.query(
            "INSERT INTO RelatedProducts (product_id, related_product_id) VALUES (?, ?)",
            [relatedId, productId]
          );
        } catch (e: any) {
          if (e.code !== 'ER_DUP_ENTRY') {
            throw e;
          }
        }
      }
    }

    const [updatedRows] = await connection.query("SELECT * FROM products WHERE product_id = ?", [productId]);
    const [relatedRows] = await connection.query(
      "SELECT p.* FROM products p JOIN RelatedProducts rp ON p.product_id = rp.related_product_id WHERE rp.product_id = ?",
      [productId]
    );

    const updatedProduct = (updatedRows as any[])[0];
    const relatedProducts = (relatedRows as any[]).map(p => ({
      id: p.product_id,
      title: p.title,
      description: p.description,
      price: p.price
    }));

    return {
      id: updatedProduct.product_id,
      title: updatedProduct.title,
      description: updatedProduct.description,
      price: updatedProduct.price,
      related: relatedProducts
    };

  } catch (e) {
    console.error("Error updating product:", e);
    return null;
  }
}

export async function createProduct(productData: {
  name: string;
  description: string;
  price: number;
}): Promise<IProduct> {
  try {
    const connection = await initDataBase();
    if (!connection) {
      throw new Error("Database connection failed");
    }

    const productId = require('uuid').v4();
    
    await connection.query(
      "INSERT INTO products (product_id, title, description, price) VALUES (?, ?, ?, ?)",
      [productId, productData.name, productData.description, productData.price]
    );

    return {
      id: productId,
      title: productData.name,
      description: productData.description,
      price: productData.price,
      related: [],
      comments: [],
      images: []
    };
  } catch (error) {
    console.error("Error creating product:", error);
    throw error;
  }
}
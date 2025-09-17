import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchProductById, fetchRelatedProducts, addComment } from "../api/products-api";
import Loader from "../components/Loader";
import CommentForm from "../components/CommentForm";

type Comment = { title: string; email: string; body: string };
type RelatedProduct = { product_id: string; title: string; description: string; price: number };

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<RelatedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    
    const fetchData = async () => {
      try {
        const prodRes = await fetchProductById(id);
        setProduct(prodRes.data);
        setComments(prodRes.data.comments || []);

        const relatedRes = await fetchRelatedProducts(id);
        setRelatedProducts(relatedRes.data || []);
      } catch (err) {
        console.error("Error fetching data:", err);
        setRelatedProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleAddComment = (comment: Comment) => {
    if (!id) return;
    addComment(id, comment).then(res => setComments(prev => [...prev, res.data]));
  };

  if (loading) return <Loader />;
  if (!product) return <p>Товар не найден</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h1>{product.title}</h1>
      <img src={product.image || "/placeholder.png"} alt={product.title} width={200} />
      <p>{product.description}</p>
      <p>Цена: {product.price}</p>

      {relatedProducts.length > 0 && (
        <div style={{ marginTop: "30px" }}>
          <h3>Похожие товары</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
            {relatedProducts.map((relatedProduct) => (
              <div
                key={relatedProduct.product_id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  padding: "15px",
                  width: "200px",
                  cursor: "pointer",
                  transition: "box-shadow 0.2s",
                }}
                onClick={() => navigate(`/product/${relatedProduct.product_id}`)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <h4 style={{ margin: "0 0 10px 0", fontSize: "16px" }}>
                  {relatedProduct.title}
                </h4>
                <p style={{ margin: "0 0 10px 0", color: "#666", fontSize: "14px" }}>
                  {relatedProduct.description}
                </p>
                <p style={{ margin: "0", fontWeight: "bold", color: "#2c3e50" }}>
                  ${relatedProduct.price}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3>Комментарии</h3>
      {comments.map((c, idx) => (
        <div key={idx}>
          <h4>{c.title}</h4>
          <p>{c.email}</p>
          <p>{c.body}</p>
        </div>
      ))}

      <h3>Добавить комментарий</h3>
      <CommentForm onSubmit={handleAddComment} />
    </div>
  );
};

export default ProductDetails;
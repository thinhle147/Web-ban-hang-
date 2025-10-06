import { React, useEffect, useState } from "react";
import CustomInput from "../components/CustomInput";
import ReactQuill from "react-quill";
import { useLocation, useNavigate } from "react-router-dom";
import "react-quill/dist/quill.snow.css";
import { toast } from "react-toastify";
import * as yup from "yup";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import { getBrands } from "../features/brand/brandSlice";
import { getCategories } from "../features/pcategory/pcategorySlice";
import { getColors } from "../features/color/colorSlice";
import { Select } from "antd";
import Dropzone from "react-dropzone";
import { delImg, uploadImg } from "../features/upload/uploadSlice";
import {
  createProducts,
  getAProduct,
  resetState,
  updateAProduct,
} from "../features/product/productSlice";

let schema = yup.object().shape({
  title: yup.string().required("Title is Required"),
  description: yup.string().required("Description is Required"),
  price: yup.number().required("Price is Required"),
  brand: yup.string().required("Brand is Required"),
  category: yup.string().required("Category is Required"),
  tags: yup.string().required("Tag is Required"),
  color: yup
      .array()
      .min(1, "Pick at least one color")
      .required("Color is Required"),
  quantity: yup.number().required("Quantity is Required"),
  images: yup.array().min(0, "Images must be array"),
});

const Addproduct = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const getProductId = location.pathname.split("/")[3];
  const navigate = useNavigate();

  const [color, setColor] = useState([]);
  const [images, setImages] = useState([]);
  // 👉 Thêm state cho URL nhập thủ công (external URLs)
  const [enteredUrls, setEnteredUrls] = useState([]);

  useEffect(() => {
    dispatch(getBrands());
    dispatch(getCategories());
    dispatch(getColors());
  }, [dispatch]);

  const brandState = useSelector((state) => state.brand.brands);
  const catState = useSelector((state) => state.pCategory.pCategories);
  const colorState = useSelector((state) => state.color.colors);
  const imgState = useSelector((state) => state?.upload?.images);
  const newProduct = useSelector((state) => state.product);

  const {
    isSuccess,
    isError,
    isLoading,
    createdProduct,
    updatedProduct,
    productName,
    productDesc,
    productPrice,
    productBrand,
    productCategory,
    productTag,
    productColors,
    productQuantity,
    productImages,
  } = newProduct;

  useEffect(() => {
    if (getProductId !== undefined) {
      dispatch(getAProduct(getProductId));
    } else {
      dispatch(resetState());
    }
  }, [getProductId, dispatch]);

  useEffect(() => {
    if (isSuccess && createdProduct) {
      toast.success("Product Added Successfullly!");
    }
    if (isSuccess && updatedProduct) {
      toast.success("Product Updated Successfullly!");
      navigate("/admin/list-product");
    }
    if (isError) {
      toast.error("Something Went Wrong!");
    }
  }, [isSuccess, isError, isLoading, createdProduct, updatedProduct, navigate]);

  // Tạo options cho color
  const coloropt = [];
  colorState.forEach((i) => {
    coloropt.push({
      label: (
          <div className="col-3">
            <ul
                className="colors ps-0"
                style={{
                  width: "20px",
                  height: "20px",
                  marginBottom: "10px",
                  backgroundColor: i.title,
                  borderRadius: "50%",
                  listStyle: "none",
                  border: "2px solid transparent",
                }}
            ></ul>
          </div>
      ),
      value: i._id,
    });
  });

  const productcolor = productColors?.map((i) => i._id) || [];

  // 👉 formik khai báo trước
  const formik = useFormik({
    initialValues: {
      title: productName || "",
      description: productDesc || "",
      price: productPrice || "",
      brand: productBrand || "",
      category: productCategory || "",
      tags: productTag || "",
      color: productcolor || [],
      quantity: productQuantity || "",
      images: productImages || [],
    },
    enableReinitialize: true, // ⚡ cần để khi edit có data thì formik update
    validationSchema: schema,
    onSubmit: (values) => {
      if (getProductId !== undefined) {
        const data = { id: getProductId, productData: values };
        dispatch(updateAProduct(data));
      } else {
        dispatch(createProducts(values));
        formik.resetForm();
        setColor([]);
        setImages([]);
        setEnteredUrls([]); // 👉 Reset enteredUrls sau submit
        setTimeout(() => {
          dispatch(resetState());
        }, 3000);
      }
    },
  });

  // 👉 update formik values sau khi có imgState hoặc productImages
  useEffect(() => {
    const img = imgState?.map((i) => ({
      public_id: i.public_id,
      url: i.url,
    })) || [];

    // 👉 Merge: productImages (old, có thể có external URLs) + uploaded img + enteredUrls (new external)
    // Giả sử productImages có thể chứa cả {public_id, url} và {url}
    const mergedImages = [
      ...(productImages || []),
      ...img,
      ...enteredUrls.map((url) => ({ url })) // External: chỉ {url}, không public_id
    ];
    formik.setFieldValue("images", mergedImages);
    setImages(mergedImages);

    const colorValue = color.length > 0 ? color : productcolor || [];
    formik.setFieldValue("color", colorValue);
  }, [color, imgState, productImages, productColors, enteredUrls]); // 👉 Thêm enteredUrls vào deps

  const handleColors = (e) => {
    setColor(e);
    formik.setFieldValue("color", e);
  };

  // 👉 Handler cho nhập URL: textarea để nhập multiple URLs (một dòng một)
  const handleUrlInputChange = (e) => {
    const urls = e.target.value
        .split('\n')
        .map((url) => url.trim())
        .filter((url) => url); // Lọc rỗng
    setEnteredUrls(urls);
  };

  // 👉 Xóa image: nếu có public_id thì dispatch delImg, else xóa local
  const handleDeleteImage = (image) => {
    if (image.public_id) {
      dispatch(delImg(image.public_id));
    } else {
      // External URL: xóa từ enteredUrls
      setEnteredUrls((prev) => prev.filter((url) => url !== image.url));
    }
  };

  return (
      <div>
        <h3 className="mb-4 title">
          {getProductId !== undefined ? "Edit" : "Add"} Product
        </h3>
        <div>
          <form
              onSubmit={formik.handleSubmit}
              className="d-flex gap-3 flex-column"
          >
            <CustomInput
                type="text"
                label="Enter Product Title"
                name="title"
                onChng={formik.handleChange("title")}
                onBlr={formik.handleBlur("title")}
                val={formik.values.title}
            />
            <div className="error">
              {formik.touched.title && formik.errors.title}
            </div>

            <div className="">
              <ReactQuill
                  theme="snow"
                  name="description"
                  onChange={(val) => formik.setFieldValue("description", val)}
                  value={formik.values.description}
              />
            </div>
            <div className="error">
              {formik.touched.description && formik.errors.description}
            </div>

            <CustomInput
                type="number"
                label="Enter Product Price"
                name="price"
                onChng={formik.handleChange("price")}
                onBlr={formik.handleBlur("price")}
                val={formik.values.price}
            />
            <div className="error">
              {formik.touched.price && formik.errors.price}
            </div>

            <select
                name="brand"
                onChange={formik.handleChange("brand")}
                onBlur={formik.handleBlur("brand")}
                value={formik.values.brand}
                className="form-control py-3 mb-3"
            >
              <option value="">Select Brand</option>
              {brandState.map((i, j) => {
                return (
                    <option key={j} value={i.title}>
                      {i.title}
                    </option>
                );
              })}
            </select>
            <div className="error">
              {formik.touched.brand && formik.errors.brand}
            </div>

            <select
                name="category"
                onChange={formik.handleChange("category")}
                onBlur={formik.handleBlur("category")}
                value={formik.values.category}
                className="form-control py-3 mb-3"
            >
              <option value="">Select Category</option>
              {catState.map((i, j) => {
                return (
                    <option key={j} value={i.title}>
                      {i.title}
                    </option>
                );
              })}
            </select>
            <div className="error">
              {formik.touched.category && formik.errors.category}
            </div>

            <select
                name="tags"
                onChange={formik.handleChange("tags")}
                onBlur={formik.handleBlur("tags")}
                value={formik.values.tags}
                className="form-control py-3 mb-3"
            >
              <option value="" disabled>
                Select Category
              </option>
              <option value="featured">Featured</option>
              <option value="popular">Popular</option>
              <option value="special">Special</option>
            </select>
            <div className="error">
              {formik.touched.tags && formik.errors.tags}
            </div>

            <Select
                mode="multiple"
                allowClear
                className="w-100"
                placeholder="Select colors"
                value={formik.values.color}
                onChange={handleColors}
                options={coloropt}
            />
            <div className="error">
              {formik.touched.color && formik.errors.color}
            </div>

            <CustomInput
                type="number"
                label="Enter Product Quantity"
                name="quantity"
                onChng={formik.handleChange("quantity")}
                onBlr={formik.handleBlur("quantity")}
                val={formik.values.quantity}
            />
            <div className="error">
              {formik.touched.quantity && formik.errors.quantity}
            </div>

            {/* 👉 Phần upload file giữ nguyên */}
            <div className="bg-white border-1 p-5 text-center">
              <Dropzone
                  onDrop={(acceptedFiles) => {
                    const formData = new FormData();
                    acceptedFiles.forEach((file) => {
                      formData.append("images", file);
                    });
                    dispatch(uploadImg(formData));
                  }}
              >
                {({ getRootProps, getInputProps }) => (
                    <section>
                      <div {...getRootProps()}>
                        <input {...getInputProps()} />
                        <p>
                          Drag 'n' drop some files here, or click to select files
                        </p>
                      </div>
                    </section>
                )}
              </Dropzone>
            </div>

            {/* 👉 Thêm input cho URL external (textarea để nhập multiple) */}
            <div className="mb-3">
              <label htmlFor="imageUrls" className="form-label">
                Enter Image URLs (one per line)
              </label>
              <textarea
                  id="imageUrls"
                  className="form-control"
                  rows="3"
                  placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg"
                  value={enteredUrls.join('\n')}
                  onChange={handleUrlInputChange}
              />
              <small className="text-muted">Enter full URLs, one per line. Valid URLs only.</small>
            </div>

            {/* 👉 Hiển thị merged images: uploaded + entered URLs + old */}
            <div className="showimages d-flex flex-wrap gap-3">
              {(images || []).map((i, j) => {
                return (
                    <div className="position-relative" key={j}>
                      <button
                          type="button"
                          onClick={() => handleDeleteImage(i)} // 👉 Sử dụng handler mới
                          className="btn-close position-absolute"
                          style={{ top: "10px", right: "10px" }}
                      ></button>
                      <img src={i.url} alt="" width={200} height={200} />
                    </div>
                );
              })}
            </div>

            <button
                className="btn btn-success border-0 rounded-3 my-5"
                type="submit"
            >
              {getProductId !== undefined ? "Edit" : "Add"} Product
            </button>
          </form>
        </div>
      </div>
  );
};

export default Addproduct;

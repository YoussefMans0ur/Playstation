import React from "react";

export default function Footer() {
  return (
    <footer
      className="text-center bg-dark fixed-bottom py-2 mt-5"
    >
      <span className="text-white">
        <span className="">© Classico </span>{new Date().getFullYear()} by <span className="fw-bold">Youssef Mansour</span>
      </span>
    </footer>
  );
}
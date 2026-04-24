import Navbar from "../components/Navbar.jsx";
import HeroSection from "../components/HeroSection.jsx";
import CTASection from "../components/CTASection.jsx";
import TestimonialFlow from "../components/TestimonialFlow.jsx";
import FeatureFlow from "../components/FeatureFlow.jsx";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthModal } from "../context/AuthModalContext";

export default function Home({ openAuth }) {
  const { isAuthenticated } = useAuthModal();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated]);
  return (
    <>
      <Navbar openAuth={openAuth} />
      <HeroSection openAuth={openAuth} />
      <FeatureFlow />
      <TestimonialFlow />
      <CTASection />
    </>
  );
}

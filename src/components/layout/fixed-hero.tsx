"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export default function FixedHero({
  image,
  mobileImage,
  className,
  children,
}: {
  image: string;
  mobileImage?: string;
  className: string;
  children: ReactNode;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    });

    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={heroRef} className={`hero-section ${className}`}>
      <div
        aria-hidden="true"
        className="hero-image-layer"
        data-visible={isVisible}
        style={
          {
            "--hero-image": `url("${image}")`,
            "--hero-mobile-image": `url("${mobileImage ?? image}")`,
          } as CSSProperties
        }
      />
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-background via-background/75 to-transparent" />
      <div className="relative z-20 mx-auto w-full max-w-7xl px-4 pt-8 pb-10 md:pb-12">
        {children}
      </div>
    </section>
  );
}

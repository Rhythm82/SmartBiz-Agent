import { motion } from "framer-motion";

const testimonials = [
  {
    name: "Neha Jain",
    role: "Home Bakery Owner",
    img: "https://www.shutterstock.com/shutterstock/videos/1064040565/thumb/4.jpg?ip=x480",
    text: "Orders now come automatically from WhatsApp. I just prepare and deliver.",
  },
  {
    name: "Ravi Sharma",
    role: "Retail Store Owner",
    img: "https://www.shutterstock.com/image-photo/portrait-smiling-indian-male-grocery-260nw-2220824851.jpg",
    text: "BharatBiz AI replies to customers even when my shop is closed.",
  },  
  {
    name: "Ayesha Khan",
    role: "Fruit Business Owner",
    img: "https://img.freepik.com/premium-photo/smiling-indian-male-worker-fruit-shop-with-folded-hands-looking-camera_512242-7488.jpg",
    text: "Voice orders in Hindi made my business faster and stress-free.",
  },
  {
    name: "Suresh Patel",
    role: "Grocery Store Owner",
    img: "https://as2.ftcdn.net/v2/jpg/04/76/70/71/1000_F_476707113_2Tq5SJjdtldq2DEQ13K45Z8nXLEslguI.jpg",
    text: "Automated invoicing saves me hours every day.",
  },
  {
    name: "Priya Singh",
    role: "Fashion Boutique Owner",
    img: "https://thumbs.dreamstime.com/b/business-lady-shop-owner-cashmere-yak-wool-shawls-female-seller-goa-india-180562934.jpg",
    text: "Customer orders get tracked easily with AI.",
  },
  {
    name: "Amit Verma",
    role: "Cafe Owner",
    img: "https://img.freepik.com/premium-photo/young-indian-man-smiling-coffee-shop-counter-successful-business-owner-concept-entrepreneurship-small-business-owner-coffee-shop-young-indian-smiling_864588-74740.jpg",
    text: "WhatsApp orders now run without me being online.",
  },
  {
    name: "Ritika Das",
    role: "Home Decor Seller",
    img: "https://tse2.mm.bing.net/th/id/OIP.l9JsF1T_SQDc_ht1XWiEIQHaMs?w=700&h=1200&rs=1&pid=ImgDetMain&o=7&rm=3",
    text: "I can focus on creativity while AI handles orders.",
  },
];

export default function SmoothCarousel() {
  // Duplicate the array to make seamless looping
  const loopTestimonials = [...testimonials, ...testimonials];

  return (
    <section className="relative py-40  overflow-hidden">
      <h2 className="text-4xl md:text-5xl font-bold text-center text-sand mb-24">
        Trusted by Indian businesses
      </h2>

      <div className="relative w-full overflow-hidden">
        <motion.div
          className="flex gap-14"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            x: {
              repeat: Infinity,
              repeatType: "loop",
              duration: testimonials.length * 4, // adjust speed here
              ease: "linear",
            },
          }}
        >
          {loopTestimonials.map((t, i) => (
            <motion.div
              key={i}
              whileHover={{
                y: -8,
                boxShadow: "0 20px 40px rgba(210,170,120,0.3)",
              }}
              className="min-w-[300px] md:min-w-[350px] p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-[0_0_50px_rgba(210,170,120,0.15)]"
            >
              <img
                src={t.img}
                alt={t.name}
                className="w-full h-56 object-cover rounded-2xl mb-6"
              />
              <p className="text-gray-300 text-lg leading-relaxed mb-6">
                “{t.text}”
              </p>
              <div>
                <div className="text-sand font-semibold">{t.name}</div>
                <div className="text-sm text-gray-400">{t.role}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}









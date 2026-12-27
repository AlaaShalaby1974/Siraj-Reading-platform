export function Hero() {
  return (
    <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-20"
      >
        <source src="https://videos.pexels.com/video-files/5088096/5088096-hd_1920_1080_25fps.mp4" type="video/mp4" />
      </video>
      
      <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 via-transparent to-blue-500/10"></div>
      
      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
        <div className="inline-block mb-6 px-6 py-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg">
          <span className="text-orange-600 font-semibold text-sm">منصة تعليمية متخصصة</span>
        </div>
        
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
          <span className="block mb-2">رحلة القراءة</span>
          <span className="bg-gradient-to-l from-orange-600 via-orange-500 to-blue-600 bg-clip-text text-transparent">
            تبدأ من هنا
          </span>
        </h1>
        
        <p className="text-xl sm:text-2xl text-gray-700 mb-8 max-w-2xl mx-auto leading-relaxed">
          مكتبة رقمية عربية شاملة لتنمية مهارات القراءة من الروضة حتى الثانوية
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button onClick={() => document.getElementById("sign-in")?.scrollIntoView({ behavior: "smooth" })} className="group px-8 py-4 bg-gradient-to-l from-orange-600 to-orange-500 text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
            <span className="flex items-center gap-2">
              ابدأ الآن
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </span>
          </button>
          
          <button className="px-8 py-4 bg-white text-gray-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 border-2 border-gray-200">
            اكتشف المزيد
          </button>
        </div>
        
        <div className="mt-12 grid grid-cols-3 gap-8 max-w-2xl mx-auto">
          <div className="text-center">
            <div className="text-4xl font-bold bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent mb-2">
              1000+
            </div>
            <div className="text-sm text-gray-600 font-medium">كتاب رقمي</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent mb-2">
              12
            </div>
            <div className="text-sm text-gray-600 font-medium">مستوى قرائي</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent mb-2">
              24/7
            </div>
            <div className="text-sm text-gray-600 font-medium">متاح دائماً</div>
          </div>
        </div>
      </div>
    </section>
  );
}

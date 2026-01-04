export function AboutUs() {
  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative py-20 bg-gradient-to-b from-orange-50 to-white overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 right-10 w-72 h-72 bg-orange-500 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-blue-500 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-block mb-6 px-6 py-2 bg-white rounded-full shadow-lg">
            <span className="text-orange-600 font-bold text-sm">من نحن</span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 mb-6">
            <span className="block mb-2">سِراج</span>
            <span className="bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent">
              نقرأ لنضيء العقول
            </span>
          </h1>
          
          <p className="text-xl text-gray-700 leading-relaxed max-w-3xl mx-auto">
            منصة رقمية تعليمية متخصصة في القراءة العربية، صُمّمت لدعم المدارس في بناء ثقافة قراءة مستدامة وتنمية مهارات الفهم القرائي لدى الطلبة من مرحلة رياض الأطفال حتى الصف الثاني عشر.
          </p>
        </div>
      </section>

      {/* About Content */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                مكتبة عربية رقمية منتقاة بعناية
              </h2>
              <p className="text-lg text-gray-700 leading-relaxed mb-6">
                توفّر سِراج مكتبة عربية رقمية منتقاة بعناية تضم قصصًا مصوّرة، كتبًا تعليمية، نصوصًا أدبية، وروايات تناسب مختلف المراحل العمرية ومستويات القراءة، ضمن بيئة تعليمية آمنة ومحفّزة، تراعي الفروق الفردية وتدعم التدرّج في بناء المهارات.
              </p>
              <p className="text-lg text-gray-700 leading-relaxed">
                تعتمد المنصة على نظام ذكي لتتبع الأداء القرائي، يمكّن المدارس والمعلمين من متابعة عدد الكتب المقروءة، ومدة القراءة، وتطوّر الطالب بمرور الوقت، من خلال تقارير دقيقة تدعم التقييم التربوي واتخاذ القرار التعليمي.
              </p>
            </div>
            
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-br from-orange-200 to-blue-200 rounded-3xl blur-2xl opacity-30"></div>
              <img
                src="https://polished-pony-114.convex.cloud/api/storage/ed166c05-02a6-4043-883e-96711cfaaf63"
                alt="مكتبة عربية رقمية"
                className="relative rounded-3xl shadow-2xl w-full h-96 object-cover"
              />
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-blue-50 rounded-3xl p-12 mb-20">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">هدفنا</h2>
              <p className="text-xl text-gray-700 max-w-3xl mx-auto">
                تسعى سِراج إلى أن تكون شريكًا موثوقًا للمدارس في تمكين اللغة العربية رقميًا، وتحويل القراءة من نشاط تقليدي إلى تجربة تعليمية مؤثرة ذات أثر قابل للقياس.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-20 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Vision */}
            <div className="group relative bg-white rounded-3xl p-10 shadow-xl hover:shadow-2xl transition-all duration-300 border-2 border-orange-100 hover:border-orange-300">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-l from-orange-500 to-orange-600 rounded-t-3xl"></div>
              
              <div className="mb-6">
                <img
                  src="https://polished-pony-114.convex.cloud/api/storage/9d9ca2b9-8a5c-407d-8535-e20b63cfb839"
                  alt="الرؤية"
                  className="w-full h-48 object-cover rounded-2xl mb-6"
                />
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center text-white shadow-lg mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
              </div>

              <h3 className="text-3xl font-bold text-gray-900 mb-4">الرؤية</h3>
              <p className="text-lg text-gray-700 leading-relaxed">
                أن تكون سِراج المنصة الرقمية الرائدة للقراءة العربية المدرسية، والمصدر الأول في بناء أجيال قارئة، واعية، ومتصلة بلغتها وهويتها في العصر الرقمي.
              </p>
            </div>

            {/* Mission */}
            <div className="group relative bg-white rounded-3xl p-10 shadow-xl hover:shadow-2xl transition-all duration-300 border-2 border-blue-100 hover:border-blue-300">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-l from-blue-500 to-blue-600 rounded-t-3xl"></div>
              
              <div className="mb-6">
                <img
                  src="https://polished-pony-114.convex.cloud/api/storage/2f596e8b-b027-44ee-9ec5-80e3cdf1e859"
                  alt="الرسالة"
                  className="w-full h-48 object-cover rounded-2xl mb-6"
                />
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
              </div>

              <h3 className="text-3xl font-bold text-gray-900 mb-4">الرسالة</h3>
              <p className="text-lg text-gray-700 leading-relaxed">
                تقديم تجربة قراءة عربية رقمية عالية الجودة، قائمة على محتوى أصيل وتقنيات تتبع ذكية، تمكّن المدارس والمعلمين من تنمية مهارات القراءة، وقياس الأثر القرائي، وبناء طالب قارئ يمتلك الوعي اللغوي والفكري.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pitch Section */}
      <section className="py-20 bg-gradient-to-br from-orange-500 to-blue-600 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">
              سِراج للمدارس والجهات التعليمية
            </h2>
            <p className="text-xl opacity-90 leading-relaxed">
              منصة قراءة عربية رقمية ذكية، صُمّمت خصيصًا لخدمة المدارس من رياض الأطفال حتى الصف الثاني عشر
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-10 mb-10">
            <p className="text-xl leading-relaxed mb-8">
              تجمع المنصة بين مكتبة عربية غنية وتجربة قراءة تفاعلية، ونظام دقيق لتتبع الأداء القرائي، يمكّن المدارس من الانتقال من تشجيع القراءة إلى قياس أثرها الفعلي.
            </p>

            <h3 className="text-2xl font-bold mb-6">من خلال سِراج، تستطيع المدرسة:</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-lg">متابعة عدد الكتب التي يقرؤها كل طالب</p>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-lg">قياس الوقت الذي يقضيه الطالب في القراءة</p>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <p className="text-lg">الاطلاع على تقارير تحليلية واضحة على مستوى الطالب والصف والمدرسة</p>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <p className="text-lg">تعزيز دافعية الطلبة للقراءة عبر بيئة رقمية محفّزة</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <p className="text-2xl font-bold mb-4">
              سِراج ليست مجرد مكتبة رقمية
            </p>
            <p className="text-xl opacity-90">
              بل حل تربوي متكامل يدعم اللغة العربية، ويواكب التحول الرقمي، ويضع القراءة في قلب العملية التعليمية
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-6">
            انضم إلى رحلة القراءة
          </h2>
          <p className="text-xl text-gray-700 mb-8">
            ابدأ اليوم في بناء جيل قارئ واعٍ ومتصل بلغته وهويته
          </p>
          <button className="px-10 py-4 bg-gradient-to-l from-orange-600 to-orange-500 text-white font-bold text-lg rounded-2xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
            تواصل معنا
          </button>
        </div>
      </section>
    </div>
  );
}

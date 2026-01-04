export function Logo() {
  return (
    <div className="relative w-14 h-14 flex items-center justify-center group">
      <img 
        src="https://polished-pony-114.convex.cloud/api/storage/e2f3da62-b062-4e1b-b911-433e0b5b8eb2"
        alt="شعار سراج"
        className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
      />
      
      {/* Optional glow effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-blue-400 rounded-2xl blur-md opacity-0 group-hover:opacity-30 transition-opacity"></div>
      
      {/* Corner accent */}
      <div className="absolute top-0 left-0 w-3 h-3 bg-white rounded-full opacity-40 group-hover:opacity-60 transition-opacity"></div>
    </div>
  );
}

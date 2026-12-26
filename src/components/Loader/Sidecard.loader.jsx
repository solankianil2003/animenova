import { Skeleton } from "../ui/Skeleton/Skeleton";

function SidecardLoader({ className = "" }) {
  return (
    <div className={`flex flex-col space-y-5 ${className}`}>
      <Skeleton className="w-[180px] h-[20px] rounded-lg" />
      <div className="flex flex-col space-y-3 bg-[#151624] border border-white/5 rounded-xl p-4 pt-6 w-full">
        {[...Array(10)].map((_, index) => (
          <div
            key={index}
            className="flex items-center pb-3 border-b border-white/5 last:border-b-0 last:pb-0"
          >
            <Skeleton className="w-[58px] h-[74px] shrink-0 rounded-lg" />
            <div className="flex flex-col ml-3.5 space-y-2 w-full">
              <Skeleton className="w-[85%] h-[14px] rounded-md" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="w-[40px] h-[14px] rounded-md" />
                <Skeleton className="w-[40px] h-[14px] rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SidecardLoader;

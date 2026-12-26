import { Skeleton } from "../ui/Skeleton/Skeleton";

function CategoryCardLoader({ className = "", showLabelSkeleton = true }) {
  return (
    <div className={`w-full ${className}`}>
      {showLabelSkeleton && (
        <Skeleton className="w-[200px] h-[22px] rounded-lg max-[320px]:w-[90px]" />
      )}
      <div className="grid grid-cols-6 gap-x-3.5 gap-y-8 mt-6 max-[1400px]:grid-cols-4 max-[758px]:grid-cols-3 max-[478px]:grid-cols-2">
        {[...Array(12)].map((_, index) => (
          <div
            key={index}
            className="flex flex-col"
            style={{ height: "fit-content" }}
          >
            <div className="w-full relative">
              <Skeleton className="w-full h-[250px] rounded-xl max-[1200px]:h-[35vw] max-[758px]:h-[45vw] max-[478px]:h-[60vw]" />
              <div className="absolute left-2.5 bottom-3 flex items-center gap-1.5 z-20 max-[320px]:w-[80%]">
                <Skeleton className="w-[44px] h-[18px] rounded-md" />
                <Skeleton className="w-[44px] h-[18px] rounded-md" />
              </div>
            </div>
            <Skeleton className="mt-2.5 w-[88%] h-[15px] rounded-md" />
            <div className="flex items-center gap-x-2 w-full mt-2">
              <Skeleton className="w-[38%] h-[12px] rounded-md" />
              <Skeleton className="w-[28%] h-[12px] rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CategoryCardLoader;

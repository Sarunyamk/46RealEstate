import type { ListPropertiesResponse } from "@46/api-client";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
type Context = Pick<ListPropertiesResponse["items"][number], "project" | "building">;
export function PropertyContextSummary({ project, building }: Context) {
  if (!project && !building)
    return <span className="text-muted-foreground">{labels.standaloneShort}</span>;
  return (
    <div className="grid gap-2">
      {project && (
        <div>
          <span className="block font-medium wrap-anywhere">{project.nameTh}</span>
          <span className="block text-sm text-muted-foreground">{project.projectCode}</span>
          {project.archived && (
            <span className="block text-sm text-muted-foreground">{labels.archivedContext}</span>
          )}
        </div>
      )}
      {building && (
        <div>
          <span className="block wrap-anywhere">{building.nameTh}</span>
          <span className="block text-sm text-muted-foreground">{building.buildingCode}</span>
          {!project && (
            <span className="block text-sm text-muted-foreground">{labels.standaloneBuilding}</span>
          )}
          {building.archived && (
            <span className="block text-sm text-muted-foreground">{labels.archivedContext}</span>
          )}
        </div>
      )}
    </div>
  );
}

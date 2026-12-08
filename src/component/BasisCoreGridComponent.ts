import { Priority } from "../basiscore/enum";
import IComponentManager from "../basiscore/IComponentManager";
import ISource from "../basiscore/ISource";
import IUserDefineComponent from "../basiscore/IUserDefineComponent";
import { SourceId } from "../basiscore/type-alias";
import Grid from "./grid/Grid";
import { IGridOptions } from "./grid/IOptions";

declare const $bc: Pick<IUserDefineComponent, "setSource">;
const GUIDE_OPEN = "basispanel.guide_open";
const PAGE_MOUNTED = "bp:page-mounted";
type GuideEntry = {guideId: string; pageKey: string; title: string; available: boolean};
const pendingGuides = new Map<string, GuideEntry>();
let guideSequence = 0;

function publishGuide(entry: GuideEntry) {
  // Source writes are not a queue; send grids mounted together in one update.
  if (!pendingGuides.size) setTimeout(() => {
    const rows = Array.from(pendingGuides.values());
    pendingGuides.clear();
    $bc.setSource("basispanel.guide_catalog", rows);
  }, 0);
  pendingGuides.set(entry.guideId, entry);
}

export default class BasisCoreGridComponent implements IComponentManager {
  readonly owner: IUserDefineComponent;
  private grid: Grid = null;
  private container: HTMLDivElement;
  private sourceId: SourceId = null;
  private resetSourceId: SourceId = null;
  private guideEntry?: GuideEntry;
  private guideId?: string;
  private registerGuide = (event?: Event) => {
    const config = this.grid?.materialTemplate?.guideConfig?.();
    const page = event ? (event as CustomEvent).detail : history.state;
    const levelId = page?.levelId ?? (page?.level === "corporate" ? page.corporateId :
      page?.level === "business" ? page.businessId : undefined);
    if (!config || !this.container.isConnected || this.guideEntry ||
        !document.querySelector("[data-bp-panel-guide]") ||
        !page?.level || levelId == null || page.moduleId == null || page.pageId == null) return;
    const pageKey = [page.level, levelId, page.moduleId, page.pageId].join(":");
    const guideId = this.guideId ?? (this.guideId = `grid:${config.id ?? "local"}:${++guideSequence}`);
    this.guideEntry = {guideId, pageKey, title: config.title, available: true};
    document.removeEventListener(PAGE_MOUNTED, this.registerGuide);
    publishGuide(this.guideEntry);
  };

  public get gridInstance(): Grid { return this.grid; }

  public disposeAsync(): void {
    document.removeEventListener(PAGE_MOUNTED, this.registerGuide);
    if (this.guideEntry) publishGuide({...this.guideEntry, available: false});
    this.guideEntry = undefined;
    this.grid?.materialTemplate?.dispose();
  }

  constructor(owner: IUserDefineComponent) {
    this.owner = owner;
  }


  public async initializeAsync(): Promise<void> {
    this.container = document.createElement("div");
    this.owner.setContent(this.container);
    const sourceId = await this.owner.getAttributeValueAsync("DataMemberName");
    if (sourceId) {
      this.sourceId = sourceId.toLowerCase();
      this.owner.addTrigger([this.sourceId]);
    }
    const resetSourceId = await this.owner.getAttributeValueAsync(
      "ResetSourceId"
    );
    if (resetSourceId) {
      this.resetSourceId = resetSourceId.toLowerCase();
      this.owner.addTrigger([this.resetSourceId]);
    }
  }

  private async initGridAsync(): Promise<void> {
    const optionName = await this.owner.getAttributeValueAsync("options");
    const optionUrl = await this.owner.getAttributeValueAsync("optionsUrl");
    let option: IGridOptions = null;
    if (optionUrl) {
      option = await this.owner.getLibAsync(optionName, optionUrl);
    } else {
      option = optionName ? eval(optionName) : null;
    }

    const refreshCallback = (data) => {
      if (option.refreshSourceId) {
        this.owner.setSource(option.refreshSourceId, data);
      } else {
        throw new Error(
          "For refresh grid,'refreshSourceId' property must be set in grid 'options' object!"
        );
      }
    };

    const selectionChangeCallback = (data) => {
      if (option.selectedSourceId) {
        this.owner.setSource(option.selectedSourceId, data);
      } else {
        throw new Error(
          "For receive selected row from grid,'selectedSourceId' property must be set in grid 'options' object!"
        );
      }
    };
    this.container.innerHTML = "";
    this.grid = new Grid(
      this.container,
      option,
      refreshCallback,
      selectionChangeCallback
    );
    if (this.grid.materialTemplate?.guideConfig) {
      this.owner.addTrigger([GUIDE_OPEN]);
      document.addEventListener(PAGE_MOUNTED, this.registerGuide);
      this.registerGuide();
    }
  }

  private async displayDataIfExistsAsync(): Promise<void> {
    if (this.sourceId) {
      const source = this.owner.tryToGetSource(this.sourceId);
      if (source) {
        await this.runAsync(source);
      }
    }
  }

  public async runAsync(source?: ISource): Promise<boolean> {
    if (source?.id === GUIDE_OPEN) {
      const selected = source.rows?.[0];
      if (this.guideEntry && this.container.isConnected &&
          selected?.guideId === this.guideEntry.guideId && selected.pageKey === this.guideEntry.pageKey) {
        this.grid?.materialTemplate?.openGuide(document.querySelector<HTMLElement>("[data-bp-panel-guide]") ?? undefined);
      }
      return true;
    }
    if (source?.id == this.resetSourceId) {
      this.disposeAsync();
      this.grid = null;
      await this.displayDataIfExistsAsync();
    } else {
      if (this.grid == null) {
        await this.initGridAsync();
      }
      if (source?.id === this.sourceId) {
        this.grid.setSource(source.rows, source.extra);
      } else if (
        source == null ||
        (this.owner.triggers && this.owner.triggers.indexOf(source.id) >= 0)
      ) {
        await this.displayDataIfExistsAsync();
      }
    }
    return true;
  }
}

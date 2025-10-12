import { Assets } from "../components/assets";
import { useFinanceStore } from "../store/useFinanceStore";

export function AssetsPage() {
  const {
    accounts,
    transactions,
    stockAssets,
    customStockPrices,
    realEstateAssets,
    cryptoAssets,
    dynamicAssets,
    assetBoxOrder,
    setAssetBoxOrder,
    addStockAsset,
    updateStockAsset,
    deleteStockAsset,
    addRealEstateAsset,
    updateRealEstateAsset,
    deleteRealEstateAsset,
    addCryptoAsset,
    updateCryptoAsset,
    deleteCryptoAsset,
    addDynamicAsset,
    updateDynamicAsset,
    deleteDynamicAsset,
  } = useFinanceStore();

  return (
    <Assets
      accounts={accounts}
      transactions={transactions}
      stockAssets={stockAssets}
      customStockPrices={customStockPrices}
      realEstateAssets={realEstateAssets}
      cryptoAssets={cryptoAssets}
      dynamicAssets={dynamicAssets}
      assetBoxOrder={assetBoxOrder}
      setAssetBoxOrder={setAssetBoxOrder}
      addStockAsset={addStockAsset}
      updateStockAsset={updateStockAsset}
      deleteStockAsset={deleteStockAsset}
      addRealEstateAsset={addRealEstateAsset}
      updateRealEstateAsset={updateRealEstateAsset}
      deleteRealEstateAsset={deleteRealEstateAsset}
      addCryptoAsset={addCryptoAsset}
      updateCryptoAsset={updateCryptoAsset}
      deleteCryptoAsset={deleteCryptoAsset}
      addDynamicAsset={addDynamicAsset}
      updateDynamicAsset={updateDynamicAsset}
      deleteDynamicAsset={deleteDynamicAsset}
    />
  );
}
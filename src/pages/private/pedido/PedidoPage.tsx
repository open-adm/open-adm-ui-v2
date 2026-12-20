import type { ICellRendererParams } from 'ag-grid-community'
import { useState } from 'react'
import { ApiRoutePath } from '../../../api/apiRoutes'
import { useApiPedido } from '../../../api/useApiPedido'
import { BadgeApp } from '../../../components/BadegApp/BadgeApp'
import { ButtonApp, ButtonAppVariant } from '../../../components/ButtonApp/ButtonApp'
import { DropDownApp } from '../../../components/DropDown/DropDownApp'
import { IconApp } from '../../../components/Icon/IconApp'
import { IconButtonComTolltip } from '../../../components/IconButtonComTolltip/IconButtonComTolltip'
import type { MenuAppItem } from '../../../components/MenuApp/MenuApp'
import { ModalChildren } from '../../../components/Modal/ModalChildren'
import { StackApp } from '../../../components/StackApp/StackApp'
import { TableIndex } from '../../../components/Tabela/TableIndex'
import type { TypeColumns } from '../../../components/Tabela/tabelaComDragTypes'
import { keysLocalStorage } from '../../../configs/keysLocalStorage'
import { useLocalStorageApp } from '../../../hook/useLocalStorageApp'
import { useNavigationApp } from '../../../hook/useNavigationApp'
import { useThemeApp } from '../../../hook/useThemeApp'
import { useMediaQueryApp } from '../../../hook/useMediaQueryApp'
import { PrivateRoutePath } from '../../../routes/appRoutes'
import {
  PedidoColumnField,
  PedidoStatus,
  PedidoStatusColorMap,
  PedidoStatusFiltro,
  PedidoStatusLabel,
  PedidoStatusOptions,
  type PedidoCopiaResumo,
  type PedidoFiltros,
  type PedidoPaginacao,
} from '../../../types/PedidoTypes'
import { TipoPaletaCorEnum } from '../../../types/TipoPaletaCorEnum'
import { formatarDataHoraUtcLocal } from '../../../utils/dateUtils'
import { baixarPdf } from '../../../utils/pdfUtils'
import { ExcluirPedidoButton } from './ExcluirPedidoButton'
import { PedidoMobileRow } from './PedidoMobileRow'
import { PedidoRepetirModal } from './PedidoRepetirModal'
import { PedidoRepetirAcao } from './pedidoRepetirAcao'

const PedidoTable = { Desktop: 'pedidos', Mobile: 'pedidos-mobile' } as const

const statusOptions = [{ label: 'Todos', value: PedidoStatusFiltro.Todos }, ...PedidoStatusOptions]

type PedidoPageState = {
  filtros: PedidoFiltros
  filtrosTemporarios: PedidoFiltros
  filtrosModalAberto: boolean
  refresh: number
}

export function PedidoPage() {
  const { copiar, download, excluir, previaCopia } = useApiPedido()
  const [pedidoParaRepetir, setPedidoParaRepetir] = useState<PedidoPaginacao>()
  const [resumoCopia, setResumoCopia] = useState<PedidoCopiaResumo>()
  const { getItem, removeItem, setItem } = useLocalStorageApp()
  const { navigate } = useNavigationApp()
  const { cores, getPaletteColor } = useThemeApp()
  const { isCelular } = useMediaQueryApp()
  const [state, setState] = useState<PedidoPageState>(() => {
    const statusSalvo = Number(getItem<string>(keysLocalStorage.pedidoStatusFiltro))
    const statusInicial = PedidoStatusOptions.some((option) => option.value === statusSalvo)
      ? (statusSalvo as PedidoStatus)
      : PedidoStatusFiltro.Todos
    const filtros = { statusPedido: statusInicial }
    return { filtros, filtrosTemporarios: filtros, filtrosModalAberto: false, refresh: 0 }
  })

  function abrirFiltros() {
    setState((atual) => ({
      ...atual,
      filtrosTemporarios: atual.filtros,
      filtrosModalAberto: true,
    }))
  }

  function aplicarFiltros() {
    if (state.filtrosTemporarios.statusPedido === PedidoStatusFiltro.Todos) {
      removeItem(keysLocalStorage.pedidoStatusFiltro)
    } else {
      setItem(keysLocalStorage.pedidoStatusFiltro, String(state.filtrosTemporarios.statusPedido))
    }
    setState((atual) => ({
      ...atual,
      filtros: atual.filtrosTemporarios,
      filtrosModalAberto: false,
      refresh: atual.refresh + 1,
    }))
  }

  function limparFiltros() {
    const filtrosLimpos = { statusPedido: PedidoStatusFiltro.Todos }
    removeItem(keysLocalStorage.pedidoStatusFiltro)
    setState((atual) => ({
      filtros: filtrosLimpos,
      filtrosTemporarios: filtrosLimpos,
      filtrosModalAberto: false,
      refresh: atual.refresh + 1,
    }))
  }

  async function downloadPedido(pedido: PedidoPaginacao) {
    const response = await download.fetch(pedido.id)
    if (response) baixarPdf(response, `pedido-${pedido.numero}.pdf`)
  }

  async function excluirPedido(pedido: PedidoPaginacao) {
    const sucesso = await excluir.fetch(pedido.id)
    if (sucesso) setState((atual) => ({ ...atual, refresh: atual.refresh + 1 }))
    return sucesso
  }

  async function abrirRepeticao(pedido: PedidoPaginacao) {
    setResumoCopia(undefined)
    setPedidoParaRepetir(pedido)
    setResumoCopia(await previaCopia.fetch(pedido.id))
  }

  async function repetirPedido() {
    if (!pedidoParaRepetir || !resumoCopia || copiar.loading) return
    const copia = await copiar.fetch(pedidoParaRepetir.id)
    if (copia) {
      setPedidoParaRepetir(undefined)
      setState((atual) => ({ ...atual, refresh: atual.refresh + 1 }))
    }
  }

  const desktopColumns: TypeColumns[] = [
    {
      field: PedidoColumnField.Numero,
      headerName: 'N°',
      width: 90,
      sortable: true,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        data ? `#${data.numero}` : '',
    },
    {
      field: PedidoColumnField.Cadastro,
      headerName: 'Cadastro',
      minWidth: 175,
      sortable: true,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        formatarDataHoraUtcLocal(data?.dataDeCriacao),
    },
    {
      field: PedidoColumnField.Cliente,
      headerName: 'Cliente',
      flex: 1,
      minWidth: 200,
    },
    {
      field: PedidoColumnField.Estoque,
      headerName: 'Estoque',
      width: 110,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) => {
        if (!data) return null
        if (data.statusPedido === PedidoStatus.Entregue) return 'Fechado'
        const cor =
          data.porcentagemEstoqueAtendido <= 20
            ? cores.error
            : data.porcentagemEstoqueAtendido <= 50
              ? cores.warning
              : cores.success
        return (
          <BadgeApp
            cor={cor}
            padding=".3rem .75rem"
            texto={`${data.porcentagemEstoqueAtendido}%`}
            width="72px"
          />
        )
      },
    },
    {
      field: PedidoColumnField.Status,
      headerName: 'Status',
      minWidth: 150,
      sortable: true,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        data && (
          <BadgeApp
            cor={getPaletteColor(PedidoStatusColorMap[data.statusPedido])}
            texto={PedidoStatusLabel[data.statusPedido]}
            width="100px"
          />
        ),
    },
    {
      field: PedidoColumnField.Baixar,
      headerName: 'Baixar',
      width: 100,
      sortable: false,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) => {
        if (
          !data ||
          data.statusPedido === PedidoStatus.Entregue ||
          data.statusPedido === PedidoStatus.Cancelado
        )
          return null

        return (
          <IconButtonComTolltip
            aria-label="Modificar status do pedido"
            onClick={(event) => {
              event.stopPropagation()
              navigate(`${PrivateRoutePath.PedidoModificarStatus}/${data.id}`)
            }}
            tooltip="Modificar status do pedido"
          >
            <IconApp color={cores.primary} icon="fe:app-menu" />
          </IconButtonComTolltip>
        )
      },
    },
    {
      field: PedidoColumnField.Financeiro,
      headerName: 'Financeiro',
      width: 110,
      sortable: false,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        data && (
          <IconButtonComTolltip
            aria-label="Acessar financeiro do pedido"
            onClick={(event) => {
              event.stopPropagation()
              navigate(`${PrivateRoutePath.ContaAReceber}?pedidoId=${encodeURIComponent(data.id)}`)
            }}
            tooltip="Acessar financeiro do pedido"
          >
            <IconApp color={cores.success} icon="solar:wallet-money-outline" />
          </IconButtonComTolltip>
        ),
    },
    {
      field: PedidoColumnField.Acoes,
      headerName: 'Ações',
      width: 200,
      sortable: false,
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        data && (
          <StackApp direction="row" spacing={0.5}>
            <IconButtonComTolltip
              aria-label="Visualizar pedido"
              onClick={(event) => {
                event.stopPropagation()
                navigate(`${PrivateRoutePath.PedidoVisualizar}/${data.id}`)
              }}
              tooltip="Visualizar pedido"
            >
              <IconApp color={cores.primary} icon="solar:eye-linear" />
            </IconButtonComTolltip>
            <IconButtonComTolltip
              aria-label="Download do pedido"
              disabled={download.loading}
              onClick={(event) => {
                event.stopPropagation()
                downloadPedido(data)
              }}
              tooltip="Download do pedido"
            >
              <IconApp color={cores.primary} icon="material-symbols-light:download" />
            </IconButtonComTolltip>
            <IconButtonComTolltip
              aria-label={PedidoRepetirAcao.Label}
              onClick={(event) => {
                event.stopPropagation()
                void abrirRepeticao(data)
              }}
              tooltip={PedidoRepetirAcao.Label}
            >
              <IconApp color={cores.primary} icon={PedidoRepetirAcao.Icon} />
            </IconButtonComTolltip>
            <ExcluirPedidoButton
              loading={excluir.loading}
              numero={data.numero}
              onConfirmar={() => excluirPedido(data)}
            />
          </StackApp>
        ),
    },
  ]

  const mobileColumns: TypeColumns[] = [
    {
      field: PedidoColumnField.Numero,
      headerName: 'Pedidos',
      flex: 1,
      minWidth: 280,
      sortable: false,
      cellStyle: { paddingRight: '0px' },
      cellRenderer: ({ data }: ICellRendererParams<PedidoPaginacao>) =>
        data ? (
          <PedidoMobileRow
            downloadLoading={download.loading}
            excluirLoading={excluir.loading}
            onDownload={() => downloadPedido(data)}
            onExcluir={() => excluirPedido(data)}
            onRepetir={() => abrirRepeticao(data)}
            pedido={data}
          />
        ) : null,
    },
  ]

  const menuItems: MenuAppItem[] = [
    {
      icon: 'solar:filter-linear',
      iconColor: getPaletteColor(TipoPaletaCorEnum.Primary),
      label: 'Filtros',
      onClick: abrirFiltros,
    },
  ]

  return (
    <>
      <TableIndex
        columns={isCelular ? mobileColumns : desktopColumns}
        desabilitarColunaAcoes
        desabilitarColunaAtivo
        filtroComplementar={{
          statusPedido:
            state.filtros.statusPedido === PedidoStatusFiltro.Todos
              ? undefined
              : state.filtros.statusPedido,
        }}
        menuItems={menuItems}
        nomeDaTabela={isCelular ? PedidoTable.Mobile : PedidoTable.Desktop}
        orderBy={PedidoColumnField.Numero}
        preencherLargura={isCelular}
        barraRolagemCompacta={isCelular}
        rowHeight={isCelular ? 112 : undefined}
        refreshPai={state.refresh}
        url={ApiRoutePath.Pedido}
        urlAdd={PrivateRoutePath.PedidoAdicionar}
      />
      {pedidoParaRepetir && (
        <PedidoRepetirModal
          carregandoPrevia={previaCopia.loading}
          confirmando={copiar.loading}
          numero={pedidoParaRepetir.numero}
          onClose={() => setPedidoParaRepetir(undefined)}
          onConfirmar={repetirPedido}
          onTentarNovamente={() => abrirRepeticao(pedidoParaRepetir)}
          resumo={resumoCopia}
        />
      )}
      <ModalChildren
        close={() => setState((atual) => ({ ...atual, filtrosModalAberto: false }))}
        footerChildren={
          <StackApp direction="row" spacing={1}>
            <ButtonApp onClick={limparFiltros} variant={ButtonAppVariant.Outlined}>
              Limpar filtros
            </ButtonApp>
            <ButtonApp onClick={aplicarFiltros}>Aplicar filtros</ButtonApp>
          </StackApp>
        }
        fullWidth
        maxWidth="sm"
        open={state.filtrosModalAberto}
        titulo="Filtros"
      >
        <DropDownApp
          id="statusPedido"
          label="Status"
          onChange={(_, value) =>
            setState((atual) => ({
              ...atual,
              filtrosTemporarios: { statusPedido: Number(value) },
            }))
          }
          values={statusOptions}
          value={statusOptions.find(
            (option) => option.value === state.filtrosTemporarios.statusPedido,
          )}
          keyLabel="label"
        />
      </ModalChildren>
    </>
  )
}
